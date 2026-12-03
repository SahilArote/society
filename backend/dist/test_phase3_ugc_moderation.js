"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const assert_1 = __importDefault(require("assert"));
const express_1 = __importDefault(require("express"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = require("./database/db");
const community_1 = __importDefault(require("./routes/community"));
const admin_1 = __importDefault(require("./routes/admin"));
const services_1 = __importDefault(require("./routes/services"));
const maintenance_1 = __importDefault(require("./routes/maintenance"));
const mysqlMod = __importStar(require("./database/mysql"));
const auth_1 = require("./middleware/auth");
const JWT_SECRET = process.env.JWT_SECRET || 'greengate_secret_jwt_key_2026_super_secure';
function signToken(payload) {
    return jsonwebtoken_1.default.sign(payload, JWT_SECRET, { expiresIn: '1h' });
}
async function requestJson(baseUrl, method, path, token, body) {
    const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try {
        json = JSON.parse(text);
    }
    catch {
        json = { raw: text };
    }
    return { status: res.status, json };
}
async function runTests() {
    (0, auth_1.clearRevokedTokensCache)();
    (0, db_1._resetCommunityModerationInMemoryState)();
    // 1. Validate UGC Text filtering (honest keyword + spam link + bounds validation)
    assert_1.default.strictEqual((0, db_1.validateUgcText)({ title: 'Hi', description: 'Short', location: 'Lobby' }).ok, false);
    assert_1.default.strictEqual((0, db_1.validateUgcText)({ title: 'Wallet', description: 'Visit https://phishing-site.example now!', location: 'Lobby' }).ok, false);
    assert_1.default.strictEqual((0, db_1.validateUgcText)({ title: 'Found Keys', description: 'You asshole neighbor', location: 'Tower A' }).ok, false);
    assert_1.default.strictEqual((0, db_1.validateUgcText)({ title: 'Spam Test', description: 'aaaaaaaaaaaaa spam', location: 'Gate' }).ok, false);
    assert_1.default.strictEqual((0, db_1.validateUgcText)({
        title: 'Brown leather wallet',
        description: 'Found near Tower A lobby sofa around 5 PM.',
        location: 'Tower A Lobby',
    }).ok, true);
    // 2. Seed items across two societies + soc_01 to verify ZERO cross-society leakage
    (0, db_1._seedInMemoryLostFoundForTest)({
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
    (0, db_1._seedInMemoryLostFoundForTest)({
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
    (0, db_1._seedInMemoryLostFoundForTest)({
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
    const alphaPosts = await (0, db_1.getLostFoundItems)('soc_alpha', { viewerUserId: 'res_a2', viewerRole: 'RESIDENT' });
    assert_1.default.strictEqual(alphaPosts.some(p => p.id === 'lf_alpha_1'), true);
    assert_1.default.strictEqual(alphaPosts.some(p => p.id === 'lf_beta_1'), false);
    assert_1.default.strictEqual(alphaPosts.some(p => p.id === 'lf_legacy_01'), false);
    assert_1.default.strictEqual(await (0, db_1.getLostFoundItemById)('lf_beta_1', 'soc_alpha', { viewerRole: 'RESIDENT' }), null);
    assert_1.default.strictEqual(await (0, db_1.updateLostFoundStatus)('lf_beta_1', 'soc_alpha', 'adm_alpha', 'RESOLVED', true), false);
    assert_1.default.strictEqual(await (0, db_1.deleteLostFoundItem)('lf_beta_1', 'soc_alpha', 'adm_alpha', true), false);
    // Verify services & events isolation (no soc_01 leakage)
    const servicesBeta = await (0, db_1.getSocietyServices)('soc_beta');
    assert_1.default.strictEqual(servicesBeta.some(s => s.societyId === 'soc_01'), false);
    const eventsBeta = await (0, db_1.getSocietyEvents)('soc_beta', 'all');
    assert_1.default.strictEqual(eventsBeta.some(e => e.societyId === 'soc_01'), false);
    assert_1.default.strictEqual(await (0, db_1.getSocietyEventById)('evt_01', 'soc_beta'), null);
    // 3. Report workflow: self-report rejection, duplicate rejection, cross-society rejection, auto-hide threshold (3)
    const selfRep = await (0, db_1.createContentReport)({
        societyId: 'soc_alpha',
        targetId: 'lf_alpha_1',
        reporterUserId: 'res_a1',
        reason: 'SPAM',
    });
    assert_1.default.strictEqual(selfRep.success, false);
    assert_1.default.strictEqual(selfRep.code, 'CANNOT_REPORT_OWN_CONTENT');
    const crossRep = await (0, db_1.createContentReport)({
        societyId: 'soc_beta',
        targetId: 'lf_alpha_1',
        reporterUserId: 'res_b1',
        reason: 'SPAM',
    });
    assert_1.default.strictEqual(crossRep.success, false);
    assert_1.default.strictEqual(crossRep.statusCode, 404);
    const rep1 = await (0, db_1.createContentReport)({
        societyId: 'soc_alpha',
        targetId: 'lf_alpha_1',
        reporterUserId: 'res_a2',
        reason: 'HARASSMENT',
        details: 'Offensive comment inside text',
    });
    assert_1.default.strictEqual(rep1.success, true);
    assert_1.default.strictEqual(rep1.autoHidden, false);
    const dupRep = await (0, db_1.createContentReport)({
        societyId: 'soc_alpha',
        targetId: 'lf_alpha_1',
        reporterUserId: 'res_a2',
        reason: 'SPAM',
    });
    assert_1.default.strictEqual(dupRep.success, false);
    assert_1.default.strictEqual(dupRep.statusCode, 409);
    const rep2 = await (0, db_1.createContentReport)({
        societyId: 'soc_alpha',
        targetId: 'lf_alpha_1',
        reporterUserId: 'res_a3',
        reason: 'INAPPROPRIATE',
    });
    assert_1.default.strictEqual(rep2.success, true);
    assert_1.default.strictEqual(rep2.autoHidden, false);
    // 3rd unique reporter triggers AUTO_HIDE_THRESHOLD
    const rep3 = await (0, db_1.createContentReport)({
        societyId: 'soc_alpha',
        targetId: 'lf_alpha_1',
        reporterUserId: 'res_a4',
        reason: 'SPAM',
    });
    assert_1.default.strictEqual(rep3.success, true);
    assert_1.default.strictEqual(rep3.autoHidden, true);
    // Hidden post is invisible to residents but still visible to Admin
    const residentFeedAfterAutoHide = await (0, db_1.getLostFoundItems)('soc_alpha', {
        viewerUserId: 'res_a5',
        viewerRole: 'RESIDENT',
    });
    assert_1.default.strictEqual(residentFeedAfterAutoHide.some(p => p.id === 'lf_alpha_1'), false);
    assert_1.default.strictEqual(await (0, db_1.getLostFoundItemById)('lf_alpha_1', 'soc_alpha', { viewerUserId: 'res_a5', viewerRole: 'RESIDENT' }), null);
    // 4. Admin Dismiss restores auto-hidden post
    const pendingReports = await (0, db_1.getAdminContentReports)('soc_alpha', 'PENDING');
    assert_1.default.strictEqual(pendingReports.length, 3);
    const dismissRes = await (0, db_1.resolveContentReportByAdmin)({
        reportId: rep1.report.id,
        societyId: 'soc_alpha',
        adminId: 'adm_alpha',
        action: 'DISMISS',
        notes: 'False alarm verified by committee',
    });
    assert_1.default.strictEqual(dismissRes.success, true);
    const restoredFeed = await (0, db_1.getLostFoundItems)('soc_alpha', {
        viewerUserId: 'res_a5',
        viewerRole: 'RESIDENT',
    });
    assert_1.default.strictEqual(restoredFeed.some(p => p.id === 'lf_alpha_1'), true);
    // Cross-society admin resolution is blocked
    const crossAdminRes = await (0, db_1.resolveContentReportByAdmin)({
        reportId: rep2.report.id,
        societyId: 'soc_beta',
        adminId: 'adm_beta',
        action: 'REMOVE_CONTENT',
    });
    assert_1.default.strictEqual(crossAdminRes.success, false);
    assert_1.default.strictEqual(crossAdminRes.statusCode, 404);
    // 5. Block / Unblock Workflow
    const selfBlock = await (0, db_1.blockResidentUser)({
        societyId: 'soc_alpha',
        blockerUserId: 'res_a2',
        blockedUserId: 'res_a2',
    });
    assert_1.default.strictEqual(selfBlock.success, false);
    assert_1.default.strictEqual(selfBlock.code, 'CANNOT_BLOCK_SELF');
    const blk = await (0, db_1.blockResidentUser)({
        societyId: 'soc_alpha',
        blockerUserId: 'res_a2',
        blockedUserId: 'res_a1',
        reason: 'Abusive messages',
    });
    assert_1.default.strictEqual(blk.success, true);
    // Blocker no longer sees res_a1 posts; unaffected neighbor res_a5 still sees them
    const blockerFeed = await (0, db_1.getLostFoundItems)('soc_alpha', {
        viewerUserId: 'res_a2',
        viewerRole: 'RESIDENT',
    });
    assert_1.default.strictEqual(blockerFeed.some(p => p.authorId === 'res_a1'), false);
    assert_1.default.strictEqual(await (0, db_1.getLostFoundItemById)('lf_alpha_1', 'soc_alpha', { viewerUserId: 'res_a2', viewerRole: 'RESIDENT' }), null);
    const peerFeed = await (0, db_1.getLostFoundItems)('soc_alpha', {
        viewerUserId: 'res_a5',
        viewerRole: 'RESIDENT',
    });
    assert_1.default.strictEqual(peerFeed.some(p => p.authorId === 'res_a1'), true);
    const blockedList = await (0, db_1.getBlockedUsersForResident)('res_a2', 'soc_alpha');
    assert_1.default.strictEqual(blockedList.length, 1);
    assert_1.default.strictEqual(blockedList[0].blockedUserId, 'res_a1');
    const unblk = await (0, db_1.unblockResidentUser)({
        societyId: 'soc_alpha',
        blockerUserId: 'res_a2',
        blockedUserId: 'res_a1',
    });
    assert_1.default.strictEqual(unblk, true);
    const feedAfterUnblock = await (0, db_1.getLostFoundItems)('soc_alpha', {
        viewerUserId: 'res_a2',
        viewerRole: 'RESIDENT',
    });
    assert_1.default.strictEqual(feedAfterUnblock.some(p => p.authorId === 'res_a1'), true);
    // 6. Admin SUSPEND_USER via HTTP routes + Maintenance Guard role check + missing societyId 403
    const app = (0, express_1.default)();
    app.use(express_1.default.json());
    app.use('/api/community', community_1.default);
    app.use('/api/admin', admin_1.default);
    app.use('/api/services', services_1.default);
    app.use('/api/resident/maintenance', maintenance_1.default);
    const server = await new Promise(resolve => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const port = server.address().port;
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
        assert_1.default.strictEqual(noSocResp.status, 403);
        assert_1.default.strictEqual(noSocResp.json?.error?.code, 'SOCIETY_CONTEXT_REQUIRED');
        const noSocSvcResp = await requestJson(baseUrl, 'GET', '/services', noSocietyToken);
        assert_1.default.strictEqual(noSocSvcResp.status, 403);
        // Guard cannot call resident maintenance cancel endpoint
        const guardMaint = await requestJson(baseUrl, 'POST', '/resident/maintenance/cancel-submission', guardAlphaToken, {
            invoiceId: 'inv_1',
        });
        assert_1.default.strictEqual(guardMaint.status, 403);
        // Resident submits report via HTTP POST /api/community/reports
        const httpRep = await requestJson(baseUrl, 'POST', '/community/reports', residentAlphaToken, {
            targetId: 'lf_alpha_1',
            reason: 'SCAM_FRAUD',
            details: 'Suspicious scam description',
        });
        assert_1.default.strictEqual(httpRep.status, 201);
        const createdReportId = httpRep.json?.data?.reportId;
        assert_1.default.ok(createdReportId);
        // Admin fetches queue & suspends user via PATCH /api/admin/community/reports/:id
        const adminQueue = await requestJson(baseUrl, 'GET', '/admin/community/reports?status=PENDING', adminAlphaToken);
        assert_1.default.strictEqual(adminQueue.status, 200);
        assert_1.default.ok(adminQueue.json.data.some((r) => r.id === createdReportId));
        const suspendResp = await requestJson(baseUrl, 'PATCH', `/admin/community/reports/${createdReportId}`, adminAlphaToken, { action: 'SUSPEND_USER', notes: 'Confirmed scam attempt' });
        assert_1.default.strictEqual(suspendResp.status, 200);
        assert_1.default.strictEqual((0, auth_1.isUserTokenRevoked)('res_a1'), true);
        const feedAfterSuspend = await requestJson(baseUrl, 'GET', '/community/lost-found', residentAlphaToken);
        assert_1.default.strictEqual(feedAfterSuspend.status, 200);
        assert_1.default.strictEqual(feedAfterSuspend.json.data.some((p) => p.id === 'lf_alpha_1'), false);
        const actions = await (0, db_1.getModerationActions)('soc_alpha', 20);
        assert_1.default.ok(actions.some(a => a.action === 'SUSPEND_USER'));
        assert_1.default.ok(actions.some(a => a.action === 'USER_BLOCKED'));
        assert_1.default.ok(actions.some(a => a.action === 'AUTO_HIDE_THRESHOLD'));
        // 7. MySQL Collation Alignment & getAdminContentReports SQL execution regression test
        const executedSql = [];
        const tableCollations = {
            users: 'utf8mb4_0900_ai_ci',
            lost_found_items: 'utf8mb4_0900_ai_ci',
            content_reports: 'utf8mb4_unicode_ci',
            blocked_users: 'utf8mb4_unicode_ci',
            moderation_actions: 'utf8mb4_unicode_ci',
        };
        const fakeMysqlPool = {
            query: async (sql, params = []) => {
                const clean = sql.replace(/\s+/g, ' ').trim();
                executedSql.push(clean);
                if (clean.includes('FROM INFORMATION_SCHEMA.TABLES')) {
                    const tbl = params[0] || (clean.includes("TABLE_NAME = 'users'") ? 'users' : '');
                    return [[{ TABLE_COLLATION: tableCollations[tbl] || 'utf8mb4_0900_ai_ci' }], []];
                }
                if (clean.startsWith('ALTER TABLE') && clean.includes('CONVERT TO CHARACTER SET utf8mb4')) {
                    const m = clean.match(/ALTER TABLE `([^`]+)` .* COLLATE `?([a-zA-Z0-9_]+)`?/);
                    if (m)
                        tableCollations[m[1]] = m[2];
                    return [{ affectedRows: 0 }, []];
                }
                if (clean.startsWith('SELECT COUNT(*) as count FROM')) {
                    return [[{ count: 1 }], []];
                }
                if (clean.includes('FROM content_reports r')) {
                    assert_1.default.ok(!clean.includes('ORDER BY (r.status'), 'Should use standard CASE ordering instead of parenthesized boolean');
                    assert_1.default.strictEqual(tableCollations.content_reports, 'utf8mb4_0900_ai_ci');
                    assert_1.default.strictEqual(tableCollations.blocked_users, 'utf8mb4_0900_ai_ci');
                    return [[], []];
                }
                return [[], []];
            },
        };
        const origGetPool = mysqlMod.getMysqlPool;
        mysqlMod.getMysqlPool = async () => fakeMysqlPool;
        try {
            const sqlReports = await (0, db_1.getAdminContentReports)('soc_alpha', 'PENDING');
            assert_1.default.deepStrictEqual(sqlReports, []);
            assert_1.default.ok(executedSql.some(q => q.includes('ALTER TABLE `content_reports` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci')), 'Expected mismatched content_reports collation to be aligned cleanly');
        }
        finally {
            mysqlMod.getMysqlPool = origGetPool;
        }
    }
    finally {
        server.close();
    }
    console.log('PHASE3_UGC_MODERATION_AND_ISOLATION_TESTS_PASSED');
}
runTests().catch(err => {
    console.error('PHASE 3 TEST FAILURE:', err);
    process.exit(1);
});
