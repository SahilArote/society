import assert from 'assert';
import express from 'express';
import http from 'http';
import jwt from 'jsonwebtoken';
import {
  _resetCommunityModerationInMemoryState,
  _seedInMemoryLostFoundForTest,
  validateUgcText,
  createContentReport,
  blockResidentUser,
  unblockResidentUser,
  getBlockedUsersForResident,
  getLostFoundItems,
  getLostFoundItemById,
  updateLostFoundStatus,
  deleteLostFoundItem,
  getSocietyServices,
  getSocietyEvents,
  getSocietyEventById,
  getAdminContentReports,
  resolveContentReportByAdmin,
  getModerationActions,
} from './database/db';
import communityRoutes from './routes/community';
import adminRoutes from './routes/admin';
import servicesRoutes from './routes/services';
import maintenanceRoutes from './routes/maintenance';
import * as mysqlMod from './database/mysql';
import { isUserTokenRevoked, clearRevokedTokensCache } from './middleware/auth';

const JWT_SECRET = process.env.JWT_SECRET || 'greengate_secret_jwt_key_2026_super_secure';

function signToken(payload: Record<string, any>): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
}

async function requestJson(
  baseUrl: string,
  method: string,
  path: string,
  token?: string,
  body?: any
): Promise<{ status: number; json: any }> {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

async function runTests() {
  clearRevokedTokensCache();
  _resetCommunityModerationInMemoryState();

  // 1. Validate UGC Text filtering (honest keyword + spam link + bounds validation)
  assert.strictEqual(validateUgcText({ title: 'Hi', description: 'Short', location: 'Lobby' }).ok, false);
  assert.strictEqual(validateUgcText({ title: 'Wallet', description: 'Visit https://phishing-site.example now!', location: 'Lobby' }).ok, false);
  assert.strictEqual(validateUgcText({ title: 'Found Keys', description: 'You asshole neighbor', location: 'Tower A' }).ok, false);
  assert.strictEqual(validateUgcText({ title: 'Spam Test', description: 'aaaaaaaaaaaaa spam', location: 'Gate' }).ok, false);
  assert.strictEqual(
    validateUgcText({
      title: 'Brown leather wallet',
      description: 'Found near Tower A lobby sofa around 5 PM.',
      location: 'Tower A Lobby',
    }).ok,
    true
  );

  // 2. Seed items across two societies + soc_01 to verify ZERO cross-society leakage
  _seedInMemoryLostFoundForTest({
    id: 'lf_alpha_1',
    societyId: 'soc_alpha',
    authorId: 'res_a1',
    authorName: 'Alice Alpha',
    authorFlat: 'Flat A-101',
    type: 'LOST',
    title: 'Silver Keychain',
    description: 'Lost silver keys near lift lobby',
    category: 'Keys',
    location: 'Wing A Lift',
    incidentDate: new Date().toISOString(),
    status: 'ACTIVE',
    moderationStatus: 'APPROVED',
    createdAt: new Date().toISOString(),
  });
  _seedInMemoryLostFoundForTest({
    id: 'lf_beta_1',
    societyId: 'soc_beta',
    authorId: 'res_b1',
    authorName: 'Bob Beta',
    authorFlat: 'Flat B-202',
    type: 'FOUND',
    title: 'Blue Umbrella',
    description: 'Found blue umbrella in garden',
    category: 'Other',
    location: 'Garden',
    incidentDate: new Date().toISOString(),
    status: 'ACTIVE',
    moderationStatus: 'APPROVED',
    createdAt: new Date().toISOString(),
  });
  _seedInMemoryLostFoundForTest({
    id: 'lf_legacy_01',
    societyId: 'soc_01',
    authorId: 'res_legacy',
    authorName: 'Legacy User',
    authorFlat: 'Flat 101',
    type: 'LOST',
    title: 'Legacy Post',
    description: 'Should not leak into soc_alpha',
    category: 'Other',
    location: 'Main Gate',
    incidentDate: new Date().toISOString(),
    status: 'ACTIVE',
    moderationStatus: 'APPROVED',
    createdAt: new Date().toISOString(),
  });

  // Verify isolation in DB layer (MySQL unset -> tests in-memory strict equality)
  const alphaPosts = await getLostFoundItems('soc_alpha', { viewerUserId: 'res_a2', viewerRole: 'RESIDENT' });
  assert.strictEqual(alphaPosts.some(p => p.id === 'lf_alpha_1'), true);
  assert.strictEqual(alphaPosts.some(p => p.id === 'lf_beta_1'), false);
  assert.strictEqual(alphaPosts.some(p => p.id === 'lf_legacy_01'), false);

  assert.strictEqual(await getLostFoundItemById('lf_beta_1', 'soc_alpha', { viewerRole: 'RESIDENT' }), null);
  assert.strictEqual(await updateLostFoundStatus('lf_beta_1', 'soc_alpha', 'adm_alpha', 'RESOLVED', true), false);
  assert.strictEqual(await deleteLostFoundItem('lf_beta_1', 'soc_alpha', 'adm_alpha', true), false);

  // Verify services & events isolation (no soc_01 leakage)
  const servicesBeta = await getSocietyServices('soc_beta');
  assert.strictEqual(servicesBeta.some(s => s.societyId === 'soc_01'), false);
  const eventsBeta = await getSocietyEvents('soc_beta', 'all');
  assert.strictEqual(eventsBeta.some(e => e.societyId === 'soc_01'), false);
  assert.strictEqual(await getSocietyEventById('evt_01', 'soc_beta'), null);

  // 3. Report workflow: self-report rejection, duplicate rejection, cross-society rejection, auto-hide threshold (3)
  const selfRep = await createContentReport({
    societyId: 'soc_alpha',
    targetId: 'lf_alpha_1',
    reporterUserId: 'res_a1',
    reason: 'SPAM',
  });
  assert.strictEqual(selfRep.success, false);
  assert.strictEqual(selfRep.code, 'CANNOT_REPORT_OWN_CONTENT');

  const crossRep = await createContentReport({
    societyId: 'soc_beta',
    targetId: 'lf_alpha_1',
    reporterUserId: 'res_b1',
    reason: 'SPAM',
  });
  assert.strictEqual(crossRep.success, false);
  assert.strictEqual(crossRep.statusCode, 404);

  const rep1 = await createContentReport({
    societyId: 'soc_alpha',
    targetId: 'lf_alpha_1',
    reporterUserId: 'res_a2',
    reason: 'HARASSMENT',
    details: 'Offensive comment inside text',
  });
  assert.strictEqual(rep1.success, true);
  assert.strictEqual(rep1.autoHidden, false);

  const dupRep = await createContentReport({
    societyId: 'soc_alpha',
    targetId: 'lf_alpha_1',
    reporterUserId: 'res_a2',
    reason: 'SPAM',
  });
  assert.strictEqual(dupRep.success, false);
  assert.strictEqual(dupRep.statusCode, 409);

  const rep2 = await createContentReport({
    societyId: 'soc_alpha',
    targetId: 'lf_alpha_1',
    reporterUserId: 'res_a3',
    reason: 'INAPPROPRIATE',
  });
  assert.strictEqual(rep2.success, true);
  assert.strictEqual(rep2.autoHidden, false);

  // 3rd unique reporter triggers AUTO_HIDE_THRESHOLD
  const rep3 = await createContentReport({
    societyId: 'soc_alpha',
    targetId: 'lf_alpha_1',
    reporterUserId: 'res_a4',
    reason: 'SPAM',
  });
  assert.strictEqual(rep3.success, true);
  assert.strictEqual(rep3.autoHidden, true);

  // Hidden post is invisible to residents but still visible to Admin
  const residentFeedAfterAutoHide = await getLostFoundItems('soc_alpha', {
    viewerUserId: 'res_a5',
    viewerRole: 'RESIDENT',
  });
  assert.strictEqual(residentFeedAfterAutoHide.some(p => p.id === 'lf_alpha_1'), false);
  assert.strictEqual(
    await getLostFoundItemById('lf_alpha_1', 'soc_alpha', { viewerUserId: 'res_a5', viewerRole: 'RESIDENT' }),
    null
  );

  // 4. Admin Dismiss restores auto-hidden post
  const pendingReports = await getAdminContentReports('soc_alpha', 'PENDING');
  assert.strictEqual(pendingReports.length, 3);
  const dismissRes = await resolveContentReportByAdmin({
    reportId: rep1.report!.id,
    societyId: 'soc_alpha',
    adminId: 'adm_alpha',
    action: 'DISMISS',
    notes: 'False alarm verified by committee',
  });
  assert.strictEqual(dismissRes.success, true);
  const restoredFeed = await getLostFoundItems('soc_alpha', {
    viewerUserId: 'res_a5',
    viewerRole: 'RESIDENT',
  });
  assert.strictEqual(restoredFeed.some(p => p.id === 'lf_alpha_1'), true);

  // Cross-society admin resolution is blocked
  const crossAdminRes = await resolveContentReportByAdmin({
    reportId: rep2.report!.id,
    societyId: 'soc_beta',
    adminId: 'adm_beta',
    action: 'REMOVE_CONTENT',
  });
  assert.strictEqual(crossAdminRes.success, false);
  assert.strictEqual(crossAdminRes.statusCode, 404);

  // 5. Block / Unblock Workflow
  const selfBlock = await blockResidentUser({
    societyId: 'soc_alpha',
    blockerUserId: 'res_a2',
    blockedUserId: 'res_a2',
  });
  assert.strictEqual(selfBlock.success, false);
  assert.strictEqual(selfBlock.code, 'CANNOT_BLOCK_SELF');

  const blk = await blockResidentUser({
    societyId: 'soc_alpha',
    blockerUserId: 'res_a2',
    blockedUserId: 'res_a1',
    reason: 'Abusive messages',
  });
  assert.strictEqual(blk.success, true);

  // Blocker no longer sees res_a1 posts; unaffected neighbor res_a5 still sees them
  const blockerFeed = await getLostFoundItems('soc_alpha', {
    viewerUserId: 'res_a2',
    viewerRole: 'RESIDENT',
  });
  assert.strictEqual(blockerFeed.some(p => p.authorId === 'res_a1'), false);
  assert.strictEqual(
    await getLostFoundItemById('lf_alpha_1', 'soc_alpha', { viewerUserId: 'res_a2', viewerRole: 'RESIDENT' }),
    null
  );
  const peerFeed = await getLostFoundItems('soc_alpha', {
    viewerUserId: 'res_a5',
    viewerRole: 'RESIDENT',
  });
  assert.strictEqual(peerFeed.some(p => p.authorId === 'res_a1'), true);

  const blockedList = await getBlockedUsersForResident('res_a2', 'soc_alpha');
  assert.strictEqual(blockedList.length, 1);
  assert.strictEqual(blockedList[0].blockedUserId, 'res_a1');

  const unblk = await unblockResidentUser({
    societyId: 'soc_alpha',
    blockerUserId: 'res_a2',
    blockedUserId: 'res_a1',
  });
  assert.strictEqual(unblk, true);
  const feedAfterUnblock = await getLostFoundItems('soc_alpha', {
    viewerUserId: 'res_a2',
    viewerRole: 'RESIDENT',
  });
  assert.strictEqual(feedAfterUnblock.some(p => p.authorId === 'res_a1'), true);

  // 6. Admin SUSPEND_USER via HTTP routes + Maintenance Guard role check + missing societyId 403
  const app = express();
  app.use(express.json());
  app.use('/api/community', communityRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/services', servicesRoutes);
  app.use('/api/resident/maintenance', maintenanceRoutes);

  const server = await new Promise<http.Server>(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    const residentAlphaToken = signToken({
      id: 'res_a5',
      name: 'Neighbor Five',
      mobile: '9000000005',
      role: 'RESIDENT',
      societyId: 'soc_alpha',
    });
    const adminAlphaToken = signToken({
      id: 'adm_alpha',
      name: 'Admin Alpha',
      mobile: '9999900001',
      role: 'ADMIN',
      societyId: 'soc_alpha',
    });
    const guardAlphaToken = signToken({
      id: 'grd_alpha',
      name: 'Guard Alpha',
      mobile: '9800000001',
      role: 'GUARD',
      societyId: 'soc_alpha',
    });
    const noSocietyToken = signToken({
      id: 'res_nosoc',
      name: 'No Society',
      mobile: '9000000099',
      role: 'RESIDENT',
    });

    // Missing societyId returns 403 SOCIETY_CONTEXT_REQUIRED instead of 'soc_01' or 'soc_greengate'
    const noSocResp = await requestJson(baseUrl, 'GET', '/community/lost-found', noSocietyToken);
    assert.strictEqual(noSocResp.status, 403);
    assert.strictEqual(noSocResp.json?.error?.code, 'SOCIETY_CONTEXT_REQUIRED');

    const noSocSvcResp = await requestJson(baseUrl, 'GET', '/services', noSocietyToken);
    assert.strictEqual(noSocSvcResp.status, 403);

    // Guard cannot call resident maintenance cancel endpoint
    const guardMaint = await requestJson(baseUrl, 'POST', '/resident/maintenance/cancel-submission', guardAlphaToken, {
      invoiceId: 'inv_1',
    });
    assert.strictEqual(guardMaint.status, 403);

    // Resident submits report via HTTP POST /api/community/reports
    const httpRep = await requestJson(baseUrl, 'POST', '/community/reports', residentAlphaToken, {
      targetId: 'lf_alpha_1',
      reason: 'SCAM_FRAUD',
      details: 'Suspicious scam description',
    });
    assert.strictEqual(httpRep.status, 201);
    const createdReportId = httpRep.json?.data?.reportId;
    assert.ok(createdReportId);

    // Admin fetches queue & suspends user via PATCH /api/admin/community/reports/:id
    const adminQueue = await requestJson(baseUrl, 'GET', '/admin/community/reports?status=PENDING', adminAlphaToken);
    assert.strictEqual(adminQueue.status, 200);
    assert.ok(adminQueue.json.data.some((r: any) => r.id === createdReportId));

    const suspendResp = await requestJson(
      baseUrl,
      'PATCH',
      `/admin/community/reports/${createdReportId}`,
      adminAlphaToken,
      { action: 'SUSPEND_USER', notes: 'Confirmed scam attempt' }
    );
    assert.strictEqual(suspendResp.status, 200);
    assert.strictEqual(isUserTokenRevoked('res_a1'), true);

    const feedAfterSuspend = await requestJson(baseUrl, 'GET', '/community/lost-found', residentAlphaToken);
    assert.strictEqual(feedAfterSuspend.status, 200);
    assert.strictEqual(feedAfterSuspend.json.data.some((p: any) => p.id === 'lf_alpha_1'), false);

    const actions = await getModerationActions('soc_alpha', 20);
    assert.ok(actions.some(a => a.action === 'SUSPEND_USER'));
    assert.ok(actions.some(a => a.action === 'USER_BLOCKED'));
    assert.ok(actions.some(a => a.action === 'AUTO_HIDE_THRESHOLD'));

    // 7. MySQL Collation Alignment & getAdminContentReports SQL execution regression test
    const executedSql: string[] = [];
    const tableCollations: Record<string, string> = {
      users: 'utf8mb4_0900_ai_ci',
      lost_found_items: 'utf8mb4_0900_ai_ci',
      content_reports: 'utf8mb4_unicode_ci',
      blocked_users: 'utf8mb4_unicode_ci',
      moderation_actions: 'utf8mb4_unicode_ci',
    };
    const fakeMysqlPool: any = {
      query: async (sql: string, params: any[] = []) => {
        const clean = sql.replace(/\s+/g, ' ').trim();
        executedSql.push(clean);
        if (clean.includes('FROM INFORMATION_SCHEMA.TABLES')) {
          const tbl = params[0] || (clean.includes("TABLE_NAME = 'users'") ? 'users' : '');
          return [[{ TABLE_COLLATION: tableCollations[tbl] || 'utf8mb4_0900_ai_ci' }], []];
        }
        if (clean.startsWith('ALTER TABLE') && clean.includes('CONVERT TO CHARACTER SET utf8mb4')) {
          const m = clean.match(/ALTER TABLE `([^`]+)` .* COLLATE `?([a-zA-Z0-9_]+)`?/);
          if (m) tableCollations[m[1]] = m[2];
          return [{ affectedRows: 0 }, []];
        }
        if (clean.startsWith('SELECT COUNT(*) as count FROM')) {
          return [[{ count: 1 }], []];
        }
        if (clean.includes('FROM content_reports r')) {
          assert.ok(
            !clean.includes('ORDER BY (r.status'),
            'Should use standard CASE ordering instead of parenthesized boolean'
          );
          assert.strictEqual(tableCollations.content_reports, 'utf8mb4_0900_ai_ci');
          assert.strictEqual(tableCollations.blocked_users, 'utf8mb4_0900_ai_ci');
          return [[], []];
        }
        return [[], []];
      },
    };
    const origGetPool = (mysqlMod as any).getMysqlPool;
    (mysqlMod as any).getMysqlPool = async () => fakeMysqlPool;
    try {
      const sqlReports = await getAdminContentReports('soc_alpha', 'PENDING');
      assert.deepStrictEqual(sqlReports, []);
      assert.ok(
        executedSql.some(q => q.includes('ALTER TABLE `content_reports` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci')),
        'Expected mismatched content_reports collation to be aligned cleanly'
      );
    } finally {
      (mysqlMod as any).getMysqlPool = origGetPool;
    }
  } finally {
    server.close();
  }

  console.log('PHASE3_UGC_MODERATION_AND_ISOLATION_TESTS_PASSED');
}

runTests().catch(err => {
  console.error('PHASE 3 TEST FAILURE:', err);
  process.exit(1);
});
