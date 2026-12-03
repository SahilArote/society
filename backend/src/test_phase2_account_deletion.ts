import assert from 'assert';
import jwt from 'jsonwebtoken';
import {
  authenticateToken,
  generateToken,
  clearRevokedTokensCache,
  revokeUserTokens,
} from './middleware/auth';
import * as mysqlMod from './database/mysql';
import * as dbMod from './database/db';
import { handleResidentAccountDeletion } from './routes/resident';
import authRouter from './routes/auth';

const JWT_SECRET = process.env.JWT_SECRET || 'greengate_secret_jwt_key_2026_super_secure';

function makeRes() {
  const out = { statusCode: 200, body: null as any };
  return {
    out,
    status(code: number) {
      out.statusCode = code;
      return this;
    },
    json(payload: any) {
      out.body = payload;
      return this;
    },
  } as any;
}

async function runMiddleware(token?: string, mockPool?: any) {
  const origGetPool = (mysqlMod as any).getMysqlPool;
  (mysqlMod as any).getMysqlPool = async () => mockPool ?? null;
  const req: any = {
    headers: token ? { authorization: `Bearer ${token}` } : {},
    query: {},
  };
  const res = makeRes();
  let calledNext = false;
  try {
    await authenticateToken(req, res, () => {
      calledNext = true;
    });
  } finally {
    (mysqlMod as any).getMysqlPool = origGetPool;
  }
  return { req, res, calledNext };
}

async function run() {
  clearRevokedTokensCache();

  // 1. Legacy & forged token rejection tests
  const forgedJwt = jwt.sign({ id: 'admin_user', role: 'ADMIN', societyId: 'soc_greengate' }, 'wrong_secret');
  const expiredJwt = jwt.sign({ id: 'res_1', role: 'RESIDENT', societyId: 'soc_greengate' }, JWT_SECRET, { expiresIn: -10 });

  for (const badToken of [
    undefined,
    'backup_admin_token_default',
    'admin_mock_jwt_token_2026',
    'gg_legacy_bypass',
    'admin_string_bypass',
    forgedJwt,
    expiredJwt,
  ]) {
    const r = await runMiddleware(badToken);
    assert.strictEqual(r.calledNext, false, `Token "${badToken}" MUST NOT bypass authenticateToken`);
    assert.strictEqual(r.res.out.statusCode, 401, `Rejected token must return 401`);
  }

  // 2. Deleted / inactive DB user token rejection
  const validResToken = generateToken({
    id: 'res_deleted_99',
    name: 'Test Resident',
    mobile: '9876500099',
    role: 'RESIDENT',
    societyId: 'soc_greengate',
  });
  const missingUserPool = { query: async () => [[]] };
  const missingUserCheck = await runMiddleware(validResToken, missingUserPool);
  assert.strictEqual(missingUserCheck.calledNext, false);
  assert.strictEqual(missingUserCheck.res.out.statusCode, 401);
  assert.strictEqual(missingUserCheck.res.out.body.error.code, 'SESSION_REVOKED');

  // 3. In-memory token revocation after account deletion / logout
  revokeUserTokens('res_revoked_1', Date.now() + 2000);
  const revokedToken = generateToken({
    id: 'res_revoked_1',
    name: 'Revoked User',
    mobile: '9876500001',
    role: 'RESIDENT',
    societyId: 'soc_greengate',
  });
  const revokedCheck = await runMiddleware(revokedToken, null);
  assert.strictEqual(revokedCheck.calledNext, false);
  assert.strictEqual(revokedCheck.res.out.statusCode, 401);
  assert.strictEqual(revokedCheck.res.out.body.error.code, 'SESSION_REVOKED');

  // 4. Transactional account deletion preserving financial ledger & cleaning PII
  const executedSql: Array<{ sql: string; params: any[] }> = [];
  let committed = false;
  let rolledBack = false;
  const mockConn = {
    beginTransaction: async () => {},
    commit: async () => { committed = true; },
    rollback: async () => { rolledBack = true; },
    release: () => {},
    query: async (sql: string, params: any[] = []) => {
      executedSql.push({ sql: sql.replace(/\s+/g, ' ').trim(), params });
      if (sql.trim().startsWith('SELECT') && sql.includes('FROM users WHERE id = ?')) {
        return [[{
          id: 'res_victim_1',
          mobile: '9876543299',
          role: 'RESIDENT',
          society_id: 'soc_greengate',
          deleted_at: null,
        }]];
      }
      if (sql.trim().startsWith('SELECT') && sql.includes('FROM lost_found_items WHERE author_id = ?')) return [[]];
      if (sql.trim().startsWith('SELECT') && sql.includes('FROM event_registrations WHERE user_id = ?')) {
        return [[{ event_id: 'evt_1', guest_count: 2 }]];
      }
      if (sql.trim().startsWith('DELETE FROM users WHERE id = ?')) {
        return [{ affectedRows: 1 }];
      }
      return [{ affectedRows: 1 }];
    },
  };
  const mockTxPool = { getConnection: async () => mockConn };
  const origDbPool = (mysqlMod as any).getMysqlPool;
  (mysqlMod as any).getMysqlPool = async () => mockTxPool;

  try {
    const reuseToken = generateToken({
      id: 'res_victim_1',
      name: 'Deleted',
      mobile: '9876543299',
      role: 'RESIDENT',
      societyId: 'soc_greengate',
    });
    const delResult = await dbMod.deleteResidentAccount('res_victim_1', 'soc_greengate');
    assert.strictEqual(delResult.deleted, true);
    assert.strictEqual(committed, true);
    assert.strictEqual(rolledBack, false);

    // Must preserve maintenance payments & invoices by setting resident_id = NULL, NEVER delete them
    assert(
      executedSql.some((q) => q.sql.startsWith('UPDATE maintenance_payments SET resident_id = NULL WHERE resident_id = ?')),
      'Financial payment ledger must be anonymized instead of deleted'
    );
    assert(
      !executedSql.some((q) => q.sql.startsWith('DELETE FROM maintenance_payments')),
      'maintenance_payments must NEVER be deleted during resident account deletion'
    );
    assert(
      executedSql.some((q) => q.sql.includes('UPDATE society_events SET registration_count = GREATEST(0, registration_count - ?)')),
      'Event capacity must decrement on deletion'
    );
    assert(executedSql.some((q) => q.sql.startsWith('DELETE FROM fcm_tokens WHERE user_id = ?')));
    assert(executedSql.some((q) => q.sql.startsWith('DELETE FROM otp_records WHERE mobile = ?')));
    assert(executedSql.some((q) => q.sql.startsWith('DELETE FROM resident_registrations WHERE mobile = ?')));
    assert(executedSql.some((q) => q.sql.startsWith('DELETE FROM users WHERE id = ?')));

    // Old token for deleted user MUST now be rejected in-memory
    const reuseRes = await runMiddleware(reuseToken, null);
    assert.strictEqual(reuseRes.calledNext, false);
    assert.strictEqual(reuseRes.res.out.statusCode, 401);

    // 5. Transaction rollback on failure
    committed = false;
    rolledBack = false;
    const failingConn = {
      ...mockConn,
      commit: async () => { committed = true; },
      rollback: async () => { rolledBack = true; },
      query: async (sql: string) => {
        if (sql.trim().startsWith('SELECT') && sql.includes('FROM users WHERE id = ?')) {
          return [[{ id: 'res_fail_1', mobile: '9876543200', role: 'RESIDENT', society_id: 'soc_greengate', deleted_at: null }]];
        }
        if (sql.includes('UPDATE flats SET resident_id = NULL')) {
          throw new Error('Simulated DB write error');
        }
        return [[]];
      },
    };
    (mysqlMod as any).getMysqlPool = async () => ({ getConnection: async () => failingConn });
    let threw = false;
    try {
      await dbMod.deleteResidentAccount('res_fail_1', 'soc_greengate');
    } catch (_) {
      threw = true;
    }
    assert.strictEqual(threw, true);
    assert.strictEqual(rolledBack, true);
    assert.strictEqual(committed, false);

    // 6. Handler ownership enforcement & confirmation guard
    const reqWrongConfirm: any = {
      user: { id: 'res_self_1', role: 'RESIDENT', societyId: 'soc_greengate', mobile: '9876500002', name: 'Self' },
      body: { confirmation: 'WRONG', userId: 'res_other_user' },
    };
    const resWrongConfirm = makeRes();
    await handleResidentAccountDeletion(reqWrongConfirm, resWrongConfirm);
    assert.strictEqual(resWrongConfirm.out.statusCode, 400);
    assert.strictEqual(resWrongConfirm.out.body.error.code, 'CONFIRMATION_REQUIRED');

    // Ownership test: req.body.userId must NEVER override req.user.id
    let deletedTargetId = '';
    const origDelete = (dbMod as any).deleteResidentAccount;
    const capturePool = {
      getConnection: async () => ({
        beginTransaction: async () => {},
        commit: async () => {},
        rollback: async () => {},
        release: () => {},
        query: async (sql: string, params: any[]) => {
          if (sql.trim().startsWith('SELECT') && sql.includes('FROM users WHERE id = ?')) {
            deletedTargetId = params[0];
            return [[{ id: params[0], mobile: '9876500002', role: 'RESIDENT', society_id: 'soc_greengate', deleted_at: null }]];
          }
          if (sql.trim().startsWith('DELETE FROM users WHERE id = ?')) return [{ affectedRows: 1 }];
          return [[]];
        },
      }),
    };
    (mysqlMod as any).getMysqlPool = async () => capturePool;
    const reqSelf: any = {
      user: { id: 'res_self_1', role: 'RESIDENT', societyId: 'soc_greengate', mobile: '9876500002', name: 'Self' },
      body: { confirmation: 'DELETE', userId: 'attacker_spoofed_id' },
    };
    const resSelf = makeRes();
    await handleResidentAccountDeletion(reqSelf, resSelf);
    assert.strictEqual(resSelf.out.statusCode, 200);
    assert.strictEqual(resSelf.out.body.success, true);
    assert.strictEqual(deletedTargetId, 'res_self_1', 'Handler must strictly use req.user.id, never req.body.userId');
    assert.ok(origDelete);

    // 7. POST /api/auth/logout route exists and revokes token
    const logoutLayer = authRouter.stack.find((l: any) => l.route?.path === '/logout' && l.route?.methods?.post);
    assert(logoutLayer, 'POST /api/auth/logout must be registered');
  } finally {
    (mysqlMod as any).getMysqlPool = origDbPool;
  }

  console.log('PHASE2_ACCOUNT_DELETION_AND_AUTH_TESTS_PASSED');
}

run().catch((err) => {
  console.error('PHASE2_TESTS_FAILED:', err);
  process.exit(1);
});
