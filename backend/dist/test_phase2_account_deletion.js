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
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const auth_1 = require("./middleware/auth");
const mysqlMod = __importStar(require("./database/mysql"));
const dbMod = __importStar(require("./database/db"));
const resident_1 = require("./routes/resident");
const auth_2 = __importDefault(require("./routes/auth"));
const JWT_SECRET = process.env.JWT_SECRET || 'greengate_secret_jwt_key_2026_super_secure';
function makeRes() {
    const out = { statusCode: 200, body: null };
    return {
        out,
        status(code) {
            out.statusCode = code;
            return this;
        },
        json(payload) {
            out.body = payload;
            return this;
        },
    };
}
async function runMiddleware(token, mockPool) {
    const origGetPool = mysqlMod.getMysqlPool;
    mysqlMod.getMysqlPool = async () => mockPool ?? null;
    const req = {
        headers: token ? { authorization: `Bearer ${token}` } : {},
        query: {},
    };
    const res = makeRes();
    let calledNext = false;
    try {
        await (0, auth_1.authenticateToken)(req, res, () => {
            calledNext = true;
        });
    }
    finally {
        mysqlMod.getMysqlPool = origGetPool;
    }
    return { req, res, calledNext };
}
async function run() {
    (0, auth_1.clearRevokedTokensCache)();
    // 1. Legacy & forged token rejection tests
    const forgedJwt = jsonwebtoken_1.default.sign({ id: 'admin_user', role: 'ADMIN', societyId: 'soc_greengate' }, 'wrong_secret');
    const expiredJwt = jsonwebtoken_1.default.sign({ id: 'res_1', role: 'RESIDENT', societyId: 'soc_greengate' }, JWT_SECRET, { expiresIn: -10 });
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
        assert_1.default.strictEqual(r.calledNext, false, `Token "${badToken}" MUST NOT bypass authenticateToken`);
        assert_1.default.strictEqual(r.res.out.statusCode, 401, `Rejected token must return 401`);
    }
    // 2. Deleted / inactive DB user token rejection
    const validResToken = (0, auth_1.generateToken)({
        id: 'res_deleted_99',
        name: 'Test Resident',
        mobile: '9876500099',
        role: 'RESIDENT',
        societyId: 'soc_greengate',
    });
    const missingUserPool = { query: async () => [[]] };
    const missingUserCheck = await runMiddleware(validResToken, missingUserPool);
    assert_1.default.strictEqual(missingUserCheck.calledNext, false);
    assert_1.default.strictEqual(missingUserCheck.res.out.statusCode, 401);
    assert_1.default.strictEqual(missingUserCheck.res.out.body.error.code, 'SESSION_REVOKED');
    // 3. In-memory token revocation after account deletion / logout
    (0, auth_1.revokeUserTokens)('res_revoked_1', Date.now() + 2000);
    const revokedToken = (0, auth_1.generateToken)({
        id: 'res_revoked_1',
        name: 'Revoked User',
        mobile: '9876500001',
        role: 'RESIDENT',
        societyId: 'soc_greengate',
    });
    const revokedCheck = await runMiddleware(revokedToken, null);
    assert_1.default.strictEqual(revokedCheck.calledNext, false);
    assert_1.default.strictEqual(revokedCheck.res.out.statusCode, 401);
    assert_1.default.strictEqual(revokedCheck.res.out.body.error.code, 'SESSION_REVOKED');
    // 4. Transactional account deletion preserving financial ledger & cleaning PII
    const executedSql = [];
    let committed = false;
    let rolledBack = false;
    const mockConn = {
        beginTransaction: async () => { },
        commit: async () => { committed = true; },
        rollback: async () => { rolledBack = true; },
        release: () => { },
        query: async (sql, params = []) => {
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
            if (sql.trim().startsWith('SELECT') && sql.includes('FROM lost_found_items WHERE author_id = ?'))
                return [[]];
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
    const origDbPool = mysqlMod.getMysqlPool;
    mysqlMod.getMysqlPool = async () => mockTxPool;
    try {
        const reuseToken = (0, auth_1.generateToken)({
            id: 'res_victim_1',
            name: 'Deleted',
            mobile: '9876543299',
            role: 'RESIDENT',
            societyId: 'soc_greengate',
        });
        const delResult = await dbMod.deleteResidentAccount('res_victim_1', 'soc_greengate');
        assert_1.default.strictEqual(delResult.deleted, true);
        assert_1.default.strictEqual(committed, true);
        assert_1.default.strictEqual(rolledBack, false);
        // Must preserve maintenance payments & invoices by setting resident_id = NULL, NEVER delete them
        (0, assert_1.default)(executedSql.some((q) => q.sql.startsWith('UPDATE maintenance_payments SET resident_id = NULL WHERE resident_id = ?')), 'Financial payment ledger must be anonymized instead of deleted');
        (0, assert_1.default)(!executedSql.some((q) => q.sql.startsWith('DELETE FROM maintenance_payments')), 'maintenance_payments must NEVER be deleted during resident account deletion');
        (0, assert_1.default)(executedSql.some((q) => q.sql.includes('UPDATE society_events SET registration_count = GREATEST(0, registration_count - ?)')), 'Event capacity must decrement on deletion');
        (0, assert_1.default)(executedSql.some((q) => q.sql.startsWith('DELETE FROM fcm_tokens WHERE user_id = ?')));
        (0, assert_1.default)(executedSql.some((q) => q.sql.startsWith('DELETE FROM otp_records WHERE mobile = ?')));
        (0, assert_1.default)(executedSql.some((q) => q.sql.startsWith('DELETE FROM resident_registrations WHERE mobile = ?')));
        (0, assert_1.default)(executedSql.some((q) => q.sql.startsWith('DELETE FROM users WHERE id = ?')));
        // Old token for deleted user MUST now be rejected in-memory
        const reuseRes = await runMiddleware(reuseToken, null);
        assert_1.default.strictEqual(reuseRes.calledNext, false);
        assert_1.default.strictEqual(reuseRes.res.out.statusCode, 401);
        // 5. Transaction rollback on failure
        committed = false;
        rolledBack = false;
        const failingConn = {
            ...mockConn,
            commit: async () => { committed = true; },
            rollback: async () => { rolledBack = true; },
            query: async (sql) => {
                if (sql.trim().startsWith('SELECT') && sql.includes('FROM users WHERE id = ?')) {
                    return [[{ id: 'res_fail_1', mobile: '9876543200', role: 'RESIDENT', society_id: 'soc_greengate', deleted_at: null }]];
                }
                if (sql.includes('UPDATE flats SET resident_id = NULL')) {
                    throw new Error('Simulated DB write error');
                }
                return [[]];
            },
        };
        mysqlMod.getMysqlPool = async () => ({ getConnection: async () => failingConn });
        let threw = false;
        try {
            await dbMod.deleteResidentAccount('res_fail_1', 'soc_greengate');
        }
        catch (_) {
            threw = true;
        }
        assert_1.default.strictEqual(threw, true);
        assert_1.default.strictEqual(rolledBack, true);
        assert_1.default.strictEqual(committed, false);
        // 6. Handler ownership enforcement & confirmation guard
        const reqWrongConfirm = {
            user: { id: 'res_self_1', role: 'RESIDENT', societyId: 'soc_greengate', mobile: '9876500002', name: 'Self' },
            body: { confirmation: 'WRONG', userId: 'res_other_user' },
        };
        const resWrongConfirm = makeRes();
        await (0, resident_1.handleResidentAccountDeletion)(reqWrongConfirm, resWrongConfirm);
        assert_1.default.strictEqual(resWrongConfirm.out.statusCode, 400);
        assert_1.default.strictEqual(resWrongConfirm.out.body.error.code, 'CONFIRMATION_REQUIRED');
        // Ownership test: req.body.userId must NEVER override req.user.id
        let deletedTargetId = '';
        const origDelete = dbMod.deleteResidentAccount;
        const capturePool = {
            getConnection: async () => ({
                beginTransaction: async () => { },
                commit: async () => { },
                rollback: async () => { },
                release: () => { },
                query: async (sql, params) => {
                    if (sql.trim().startsWith('SELECT') && sql.includes('FROM users WHERE id = ?')) {
                        deletedTargetId = params[0];
                        return [[{ id: params[0], mobile: '9876500002', role: 'RESIDENT', society_id: 'soc_greengate', deleted_at: null }]];
                    }
                    if (sql.trim().startsWith('DELETE FROM users WHERE id = ?'))
                        return [{ affectedRows: 1 }];
                    return [[]];
                },
            }),
        };
        mysqlMod.getMysqlPool = async () => capturePool;
        const reqSelf = {
            user: { id: 'res_self_1', role: 'RESIDENT', societyId: 'soc_greengate', mobile: '9876500002', name: 'Self' },
            body: { confirmation: 'DELETE', userId: 'attacker_spoofed_id' },
        };
        const resSelf = makeRes();
        await (0, resident_1.handleResidentAccountDeletion)(reqSelf, resSelf);
        assert_1.default.strictEqual(resSelf.out.statusCode, 200);
        assert_1.default.strictEqual(resSelf.out.body.success, true);
        assert_1.default.strictEqual(deletedTargetId, 'res_self_1', 'Handler must strictly use req.user.id, never req.body.userId');
        assert_1.default.ok(origDelete);
        // 7. POST /api/auth/logout route exists and revokes token
        const logoutLayer = auth_2.default.stack.find((l) => l.route?.path === '/logout' && l.route?.methods?.post);
        (0, assert_1.default)(logoutLayer, 'POST /api/auth/logout must be registered');
    }
    finally {
        mysqlMod.getMysqlPool = origDbPool;
    }
    console.log('PHASE2_ACCOUNT_DELETION_AND_AUTH_TESTS_PASSED');
}
run().catch((err) => {
    console.error('PHASE2_TESTS_FAILED:', err);
    process.exit(1);
});
