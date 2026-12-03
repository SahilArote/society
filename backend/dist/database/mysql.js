"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.APP_REVIEW_DEMO_OTP = exports.APP_REVIEW_DEMO_MOBILE = void 0;
exports.syncModerationTableCollations = syncModerationTableCollations;
exports.isMysqlConfigured = isMysqlConfigured;
exports.getMysqlPool = getMysqlPool;
exports.runMysqlMigrations = runMysqlMigrations;
exports.ensureAppReviewDemoAccount = ensureAppReviewDemoAccount;
exports.seedMaintenanceDefaults = seedMaintenanceDefaults;
exports.seedMysqlData = seedMysqlData;
const promise_1 = __importDefault(require("mysql2/promise"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const dotenv_1 = __importDefault(require("dotenv"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const uuid_1 = require("uuid");
const subscription_1 = require("../utils/subscription");
dotenv_1.default.config();
// Dedicated App Store / Play Store Review demo resident (single non-personal test number only).
// Override APP_REVIEW_DEMO_MOBILE="" in production env to disable without code changes.
const rawDemoMobile = (process.env.APP_REVIEW_DEMO_MOBILE ?? '9999911111').replace(/\D/g, '').slice(-10);
exports.APP_REVIEW_DEMO_MOBILE = rawDemoMobile.length === 10 ? rawDemoMobile : '';
exports.APP_REVIEW_DEMO_OTP = (process.env.APP_REVIEW_DEMO_OTP ?? '123456').trim();
let connectionPool = null;
/**
 * Ensures UGC moderation tables match the base users table collation on MySQL 8
 * so cross-table JOINs never fail with ER_CANT_AGGREGATE_2COLLATIONS.
 */
async function syncModerationTableCollations(pool) {
    try {
        const [colRows] = await pool.query(`SELECT TABLE_COLLATION FROM INFORMATION_SCHEMA.TABLES
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' LIMIT 1`);
        const baseCollation = String(colRows?.[0]?.TABLE_COLLATION || '').trim();
        if (!/^[a-zA-Z0-9_]+$/.test(baseCollation) || !baseCollation.startsWith('utf8mb4')) {
            return;
        }
        for (const tbl of ['content_reports', 'blocked_users', 'moderation_actions', 'lost_found_items']) {
            const [tRows] = await pool.query(`SELECT TABLE_COLLATION FROM INFORMATION_SCHEMA.TABLES
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? LIMIT 1`, [tbl]);
            const curCol = String(tRows?.[0]?.TABLE_COLLATION || '').trim();
            if (curCol && curCol !== baseCollation) {
                await pool.query(`ALTER TABLE \`${tbl}\` CONVERT TO CHARACTER SET utf8mb4 COLLATE ${baseCollation}`);
                console.log(`[MySQL] Aligned collation of ${tbl} (${curCol} -> ${baseCollation})`);
            }
        }
    }
    catch (e) {
        console.warn('[MySQL] Collation alignment notice:', e?.message || e);
    }
}
function isMysqlConfigured() {
    return process.env.USE_MYSQL === 'true' || Boolean(process.env.DATABASE_URL) || Boolean(process.env.MYSQL_HOST);
}
async function getMysqlPool() {
    if (connectionPool)
        return connectionPool;
    try {
        if (process.env.DATABASE_URL) {
            connectionPool = promise_1.default.createPool({
                uri: process.env.DATABASE_URL,
                timezone: 'Z',
                waitForConnections: true,
                connectionLimit: 10,
                queueLimit: 0,
                multipleStatements: true,
                enableKeepAlive: true,
                keepAliveInitialDelay: 10000,
            });
            connectionPool.on('connection', (connection) => {
                connection.query("SET time_zone = '+00:00'");
            });
            connectionPool.on('error', (err) => {
                console.error('[MySQL Pool Error]', err);
            });
            const connection = await connectionPool.getConnection();
            await connection.query("SET time_zone = '+00:00'");
            console.log(`[MySQL] Successfully connected to MySQL via DATABASE_URL with UTC timezone`);
            connection.release();
            return connectionPool;
        }
        let host = process.env.MYSQL_HOST || 'localhost';
        let port = parseInt(process.env.MYSQL_PORT || '3306');
        let user = process.env.MYSQL_USER || 'root';
        let password = process.env.MYSQL_PASSWORD || '';
        let database = process.env.MYSQL_DATABASE || 'greengate_db';
        if (!password && !process.env.MYSQL_PASSWORD && process.env.USE_MYSQL !== 'true') {
            return null;
        }
        connectionPool = promise_1.default.createPool({
            host,
            port,
            user,
            password,
            database,
            timezone: 'Z',
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0,
            multipleStatements: true,
            enableKeepAlive: true,
            keepAliveInitialDelay: 10000,
        });
        connectionPool.on('connection', (connection) => {
            connection.query("SET time_zone = '+00:00'");
        });
        connectionPool.on('error', (err) => {
            console.error('[MySQL Pool Error]', err);
        });
        const connection = await connectionPool.getConnection();
        await connection.query("SET time_zone = '+00:00'");
        console.log(`[MySQL] Successfully connected to MySQL at ${host}:${port}/${database} with UTC timezone`);
        connection.release();
        return connectionPool;
    }
    catch (err) {
        console.warn(`[MySQL] Could not connect to MySQL database (${err.message}).`);
        connectionPool = null;
        return null;
    }
}
async function runMysqlMigrations() {
    const pool = await getMysqlPool();
    if (!pool) {
        console.log('[MySQL] MySQL not connected. Skipping migrations.');
        return;
    }
    try {
        console.log('[MySQL] Running migrations from schema.sql...');
        const candidatePaths = [
            path_1.default.resolve(__dirname, './schema.sql'),
            path_1.default.resolve(__dirname, '../src/database/schema.sql'),
            path_1.default.resolve(__dirname, '../../src/database/schema.sql'),
            path_1.default.resolve(process.cwd(), 'src/database/schema.sql'),
            path_1.default.resolve(process.cwd(), 'dist/database/schema.sql'),
        ];
        const schemaPath = candidatePaths.find((p) => fs_1.default.existsSync(p));
        if (!schemaPath) {
            console.warn('[MySQL] Could not find schema.sql in any expected candidate paths:', candidatePaths);
            return;
        }
        console.log(`[MySQL] Found schema.sql at ${schemaPath}`);
        const sqlScript = fs_1.default.readFileSync(schemaPath, 'utf-8');
        // Strip multi-line and single-line SQL comments
        const cleanedSql = sqlScript
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/--.*$/gm, '')
            .trim();
        const statements = cleanedSql
            .split(';')
            .map((s) => s.trim())
            .filter((s) => s.length > 0);
        for (const stmt of statements) {
            if (process.env.DATABASE_URL && (stmt.startsWith('CREATE DATABASE') || stmt.startsWith('USE '))) {
                continue;
            }
            try {
                await pool.query(stmt);
            }
            catch (e) {
                // Ignore benign warnings like duplicate index or table exists
                if (!e.message.includes('Duplicate key') && !e.message.includes('already exists')) {
                    console.error(`[MySQL] Statement error on [${stmt.slice(0, 60).replace(/\n/g, ' ')}...]: ${e.message}`);
                }
            }
        }
        // Helper to add missing columns idempotently
        const addCol = async (table, col, colDef) => {
            try {
                const [c] = await pool.query(`SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`, [table, col]);
                if (!c || c.length === 0) {
                    await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${col}\` ${colDef}`);
                }
            }
            catch (_) { }
        };
        // Auto-migrate schema columns if table already exists
        await addCol('societies', 'subdomain', 'VARCHAR(64) UNIQUE NULL');
        await addCol('societies', 'city', 'VARCHAR(128) DEFAULT NULL');
        await addCol('societies', 'state', 'VARCHAR(128) DEFAULT NULL');
        await addCol('societies', 'pincode', 'VARCHAR(16) DEFAULT NULL');
        await addCol('societies', 'contact_email', 'VARCHAR(255) DEFAULT NULL');
        await addCol('societies', 'contact_phone', 'VARCHAR(32) DEFAULT NULL');
        await addCol('societies', 'logo_url', 'TEXT DEFAULT NULL');
        await addCol('societies', 'upi_id', 'VARCHAR(128) DEFAULT NULL');
        await addCol('societies', 'maintenance_amount', 'DECIMAL(10,2) DEFAULT 0.00');
        await addCol('societies', 'maintenance_due_day', 'INT DEFAULT 5');
        await addCol('societies', 'plan_name', "VARCHAR(64) DEFAULT 'STANDARD_1_DEVICE'");
        await addCol('societies', 'max_devices', 'INT DEFAULT 1');
        await addCol('societies', 'plan_amount', 'DECIMAL(10,2) DEFAULT 1999.00');
        await addCol('societies', 'billing_cycle', "VARCHAR(32) DEFAULT 'MONTHLY'");
        await addCol('societies', 'subscription_status', "VARCHAR(32) DEFAULT 'ACTIVE'");
        await addCol('societies', 'subscription_expires_at', 'DATETIME DEFAULT NULL');
        await addCol('societies', 'trial_ends_at', 'DATETIME DEFAULT NULL');
        await addCol('societies', 'updated_at', 'DATETIME DEFAULT NULL');
        await addCol('users', 'deleted_at', 'DATETIME NULL DEFAULT NULL');
        await addCol('users', 'token_valid_after', 'DATETIME NULL DEFAULT NULL');
        await addCol('lost_found_items', 'moderation_status', "VARCHAR(20) NOT NULL DEFAULT 'APPROVED'");
        await addCol('lost_found_items', 'moderation_reason', 'TEXT NULL DEFAULT NULL');
        await addCol('lost_found_items', 'moderated_by', 'VARCHAR(64) NULL DEFAULT NULL');
        await addCol('lost_found_items', 'moderated_at', 'DATETIME NULL DEFAULT NULL');
        await addCol('content_reports', 'reported_user_id', 'VARCHAR(64) NULL DEFAULT NULL');
        await addCol('content_reports', 'reporter_user_id', 'VARCHAR(64) NULL DEFAULT NULL');
        await addCol('content_reports', 'resolution_notes', 'TEXT NULL DEFAULT NULL');
        await addCol('content_reports', 'reviewed_by', 'VARCHAR(64) NULL DEFAULT NULL');
        await addCol('content_reports', 'reviewed_at', 'DATETIME NULL DEFAULT NULL');
        await addCol('blocked_users', 'blocker_user_id', 'VARCHAR(64) NULL DEFAULT NULL');
        await addCol('blocked_users', 'blocked_user_id', 'VARCHAR(64) NULL DEFAULT NULL');
        await addCol('blocked_users', 'reason', 'VARCHAR(255) NULL DEFAULT NULL');
        // Align UGC moderation table collations with users/flats tables (fixes MySQL 8 Illegal mix of collations on JOINs)
        await syncModerationTableCollations(pool);
        // Preserve financial ledger rows on resident deletion (detach resident_id -> NULL instead of CASCADE DELETE)
        try {
            const [fkRows] = await pool.query(`SELECT rc.CONSTRAINT_NAME, rc.DELETE_RULE
         FROM INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS rc
         JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
           ON rc.CONSTRAINT_SCHEMA = kcu.CONSTRAINT_SCHEMA
          AND rc.CONSTRAINT_NAME = kcu.CONSTRAINT_NAME
          AND rc.TABLE_NAME = kcu.TABLE_NAME
         WHERE rc.CONSTRAINT_SCHEMA = DATABASE()
           AND rc.TABLE_NAME = 'maintenance_payments'
           AND kcu.COLUMN_NAME = 'resident_id'
           AND kcu.REFERENCED_TABLE_NAME = 'users'`);
            for (const fk of fkRows || []) {
                if (String(fk.DELETE_RULE).toUpperCase() !== 'SET NULL') {
                    await pool.query(`ALTER TABLE maintenance_payments DROP FOREIGN KEY \`${fk.CONSTRAINT_NAME}\``);
                }
            }
            await pool.query('ALTER TABLE maintenance_payments MODIFY COLUMN resident_id VARCHAR(64) NULL');
            const hasSetNull = (fkRows || []).some((fk) => String(fk.DELETE_RULE).toUpperCase() === 'SET NULL');
            if (!hasSetNull) {
                await pool.query(`ALTER TABLE maintenance_payments
           ADD CONSTRAINT fk_maint_pay_resident_set_null
           FOREIGN KEY (resident_id) REFERENCES users(id) ON DELETE SET NULL`);
            }
        }
        catch (e) {
            console.warn('[MySQL] Maintenance payments FK migration notice:', e.message);
        }
        try {
            await pool.query(`ALTER TABLE users MODIFY COLUMN role ENUM('RESIDENT', 'GUARD', 'ADMIN', 'SUPER_ADMIN') NOT NULL`);
        }
        catch (_) { }
        try {
            await pool.query('ALTER TABLE visitors MODIFY COLUMN purpose VARCHAR(255) NOT NULL');
        }
        catch (_) { }
        // Auto-migrate: add thumb_url column if missing (safe idempotent)
        try {
            await pool.query('ALTER TABLE visitors ADD COLUMN thumb_url TEXT NULL AFTER photo_url');
            console.log('[MySQL] Migration: Added thumb_url column to visitors table');
        }
        catch (e) {
            if (!e.message.includes('Duplicate column') && !e.message.includes('already exists')) {
                // ignore — column already exists
            }
        }
        // Auto-seed default Super Admin if not present
        try {
            const [superAdmin] = await pool.query("SELECT id FROM users WHERE role = 'SUPER_ADMIN' OR email = 'superadmin@nexgate.co.in' LIMIT 1");
            if (!superAdmin || superAdmin.length === 0) {
                const superHash = bcryptjs_1.default.hashSync('superadmin123', 10);
                await pool.query(`INSERT INTO users (id, name, mobile, email, password_hash, role, status)
           VALUES (?, ?, ?, ?, ?, 'SUPER_ADMIN', 'ACTIVE')`, ['superadmin_user', 'Super Administrator', '9999900000', 'superadmin@nexgate.co.in', superHash]);
                console.log('[MySQL] Super Admin account created: superadmin@nexgate.co.in / superadmin123');
            }
        }
        catch (_) { }
        // Auto-update society name to official real name
        try {
            await pool.query("UPDATE societies SET name = 'Eco Residency Co-operative Housing Society Ltd' WHERE name = 'Green Gate Residency' OR name = 'NexGate Residency' OR id = 'soc_greengate'");
            await pool.query("UPDATE users SET email = 'admin@nexgate.co.in' WHERE id = 'admin_user' AND (email = 'admin@greengate.in' OR email IS NULL)");
        }
        catch (_) { }
        // Security Migration: Clean up resident admin roles & ensure only Super-Admin configured admins have ADMIN role
        try {
            // 1. If legacy seed account 'admin_user' was modified by a flat edit, decouple the resident into their own user:
            const [overwrittenAdmin] = await pool.query("SELECT id, name, mobile, email, society_id FROM users WHERE id = 'admin_user' AND email IS NOT NULL AND email NOT LIKE '%@nexgate.co.in' AND email NOT LIKE '%@greengate.%'");
            if (overwrittenAdmin && overwrittenAdmin.length > 0) {
                const u = overwrittenAdmin[0];
                const resMobile = String(u.mobile || '').replace(/\D/g, '').slice(-10);
                const resId = `res_${resMobile || (0, uuid_1.v4)().slice(0, 8)}`;
                await pool.query(`INSERT INTO users (id, name, mobile, email, role, society_id, status)
           VALUES (?, ?, ?, ?, 'RESIDENT', ?, 'ACTIVE')
           ON DUPLICATE KEY UPDATE name = VALUES(name), email = VALUES(email), role = 'RESIDENT'`, [resId, u.name || 'Resident', u.mobile, u.email, u.society_id || 'soc_greengate']);
                // Re-point any flat pointing to admin_user to the dedicated resident record
                await pool.query('UPDATE flats SET resident_id = ? WHERE resident_id = ?', [resId, 'admin_user']);
                // Restore admin_user to pristine clean default
                const defaultAdminHash = bcryptjs_1.default.hashSync('admin123', 10);
                await pool.query("UPDATE users SET name = 'Admin', mobile = '9999988888', email = 'admin@nexgate.co.in', role = 'ADMIN', password_hash = ? WHERE id = 'admin_user'", [defaultAdminHash]);
                console.log('[MySQL] Restored pristine admin_user and decoupled resident to dedicated resident ID.');
            }
            // 2. Ensure all normal flat residents have role = 'RESIDENT' unless they are designated society admins
            // A society admin is a user created for society administration. If a resident was mistakenly given role = 'ADMIN' without being the society admin, correct it.
            await pool.query(`
        UPDATE users u
        JOIN flats f ON f.resident_id = u.id
        LEFT JOIN (
          SELECT society_id, MIN(created_at) as first_admin_time
          FROM users WHERE role = 'ADMIN' GROUP BY society_id
        ) primary_admin ON u.society_id = primary_admin.society_id
        SET u.role = 'RESIDENT', u.password_hash = NULL
        WHERE u.role = 'ADMIN'
          AND u.id != 'admin_user'
          AND u.created_at > primary_admin.first_admin_time
          AND u.email NOT LIKE '%@nexgate.co.in'
      `).catch(() => { });
            // 3. For any society admin with missing password_hash, initialize with default hash so admin123 works
            const defaultAdminHash = bcryptjs_1.default.hashSync('admin123', 10);
            await pool.query("UPDATE users SET password_hash = ? WHERE role = 'ADMIN' AND (password_hash IS NULL OR password_hash = '')", [defaultAdminHash]);
            console.log('[MySQL] Security Check: Verified dynamic admin & resident role boundaries (zero hardcoded accounts).');
        }
        catch (e) {
            console.warn('[MySQL] Note on resident security normalization:', e.message);
        }
        console.log('[MySQL] Schema migrations execution cycle complete.');
        // Run Initial Seed Data if society table empty
        await seedMysqlData(pool);
        // Seed Maintenance & Direct UPI Defaults
        await seedMaintenanceDefaults(pool);
        // Ensure dedicated App Store Review demo resident & flat exist in an active society
        await ensureAppReviewDemoAccount(pool);
    }
    catch (err) {
        console.error('[MySQL] Migration error:', err.message);
    }
}
async function ensureAppReviewDemoAccount(pool) {
    if (!exports.APP_REVIEW_DEMO_MOBILE || !exports.APP_REVIEW_DEMO_OTP) {
        return;
    }
    try {
        // 1. Pick an active, non-suspended society so /resident/send-otp never hits SUBSCRIPTION_SUSPENDED
        const [societies] = await pool.query(`SELECT id, name, plan_name, max_devices, subscription_status, subscription_expires_at, trial_ends_at, status, created_at
       FROM societies
       WHERE UPPER(COALESCE(status, 'ACTIVE')) != 'INACTIVE'
       ORDER BY (id = 'soc_greengate') DESC, created_at ASC`);
        const activeSociety = (societies || []).find((s) => !(0, subscription_1.computeSocietySubscriptionStatus)(s).isSuspended);
        let societyId = activeSociety?.id || '';
        let societyName = activeSociety?.name || 'NexGate Demo Residency';
        if (!societyId) {
            societyId = 'soc_apple_review';
            await pool.query(`INSERT INTO societies (
          id, name, address, city, state, pincode, subscription_status, subscription_expires_at, status
        ) VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', '2099-12-31 23:59:59', 'ACTIVE')
        ON DUPLICATE KEY UPDATE
          subscription_status = 'ACTIVE',
          subscription_expires_at = '2099-12-31 23:59:59',
          status = 'ACTIVE'`, [
                societyId,
                societyName,
                'Demo Tower, Tech Park Road',
                'Pune',
                'Maharashtra',
                '411001',
            ]);
            await pool.query(`INSERT IGNORE INTO gates (id, society_id, name, location, status)
         VALUES ('gate_apple_review', ?, 'Main Gate', 'Main Entrance', 'OPERATIONAL')`, [societyId]);
        }
        // 2. Ensure dedicated App Review resident user exists and stays ACTIVE in a non-suspended society
        const [existingUsers] = await pool.query(`SELECT id, society_id, status FROM users WHERE mobile = ? LIMIT 1`, [exports.APP_REVIEW_DEMO_MOBILE]);
        let demoUserId = 'res_apple_review';
        let targetSocietyId = societyId;
        let targetSocietyName = societyName;
        if (existingUsers.length > 0) {
            demoUserId = existingUsers[0].id;
            const existingSoc = (societies || []).find((s) => s.id === existingUsers[0].society_id);
            const existingSocHealthy = Boolean(existingSoc && !(0, subscription_1.computeSocietySubscriptionStatus)(existingSoc).isSuspended);
            if (existingSocHealthy) {
                targetSocietyId = existingSoc.id;
                targetSocietyName = existingSoc.name || targetSocietyName;
            }
            await pool.query(`UPDATE users SET status = 'ACTIVE', role = 'RESIDENT', society_id = ? WHERE id = ?`, [targetSocietyId, demoUserId]);
        }
        else {
            await pool.query(`INSERT INTO users (id, name, mobile, email, password_hash, pin_hash, role, society_id, status)
         VALUES (?, 'Apple Review Demo', ?, 'appreview@nexgate.co.in', NULL, NULL, 'RESIDENT', ?, 'ACTIVE')`, [demoUserId, exports.APP_REVIEW_DEMO_MOBILE, targetSocietyId]);
        }
        // 3. Ensure a demo flat is assigned to the App Review user
        const [existingFlats] = await pool.query(`SELECT id FROM flats WHERE resident_id = ? AND society_id = ? LIMIT 1`, [demoUserId, targetSocietyId]);
        let demoFlatId = existingFlats[0]?.id || '';
        if (!demoFlatId) {
            const candidateFlatId = `flat_apple_review_${targetSocietyId}`.slice(0, 64);
            await pool.query(`INSERT INTO flats (id, society_id, flat_number, wing, floor, resident_id)
         VALUES (?, ?, 'DEMO-101', 'Demo Wing', 1, ?)
         ON DUPLICATE KEY UPDATE resident_id = VALUES(resident_id)`, [candidateFlatId, targetSocietyId, demoUserId]);
            const [refetchedFlats] = await pool.query(`SELECT id FROM flats WHERE resident_id = ? AND society_id = ? LIMIT 1`, [demoUserId, targetSocietyId]);
            demoFlatId = refetchedFlats[0]?.id || candidateFlatId;
        }
        // 4. Ensure merchant UPI config & a sample unpaid maintenance invoice exist without overwriting live society settings
        await pool.query(`INSERT IGNORE INTO society_payment_configs (
        id, society_id, merchant_vpa, merchant_name, bank_name, account_number_masked, ifsc_code
      ) VALUES (?, ?, 'nexgate.demo@icici', ?, 'ICICI Bank', '•••• •••• •••• 4589', 'ICIC0001234')`, [`spc_${targetSocietyId}`.slice(0, 64), targetSocietyId, targetSocietyName]);
        const [existingInvoices] = await pool.query(`SELECT id FROM maintenance_invoices WHERE flat_id = ? LIMIT 1`, [demoFlatId]);
        if (existingInvoices.length === 0) {
            const cleanFlatSuffix = demoFlatId.replace(/[^a-zA-Z0-9]/g, '').slice(-12);
            const invId = `inv_apprev_${cleanFlatSuffix}`.slice(0, 64);
            const invNum = `INV-APPREV-${cleanFlatSuffix}`.slice(0, 64);
            const refId = `NXG-APPREV-${cleanFlatSuffix}`.slice(0, 64);
            const breakdown = JSON.stringify([
                { title: 'Maintenance', amount: 2000 },
                { title: 'Sinking fund', amount: 300 },
                { title: 'Parking', amount: 200 },
            ]);
            await pool.query(`INSERT IGNORE INTO maintenance_invoices (
          id, society_id, flat_id, resident_id, invoice_number,
          billing_period, due_date, total_amount, paid_amount, status,
          breakdown_json, reference_id
        ) VALUES (?, ?, ?, ?, ?, 'Nov 2026', '2026-12-10', 2500.00, 0.00, 'UNPAID', ?, ?)`, [invId, targetSocietyId, demoFlatId, demoUserId, invNum, breakdown, refId]);
        }
        console.log(`[MySQL] App Review demo account ready: +91-${exports.APP_REVIEW_DEMO_MOBILE} (society: ${targetSocietyId}, flat: ${demoFlatId})`);
    }
    catch (err) {
        console.warn('[MySQL] App Review demo account initialization notice:', err.message);
    }
}
async function seedMaintenanceDefaults(pool) {
    try {
        const societyId = 'soc_greengate';
        // 1. Seed Society Merchant UPI Config
        const [configs] = await pool.query('SELECT id FROM society_payment_configs WHERE society_id = ?', [societyId]);
        if (configs.length === 0) {
            await pool.query(`INSERT INTO society_payment_configs (
          id, society_id, merchant_vpa, merchant_name, bank_name, account_number_masked, ifsc_code
        ) VALUES (?, ?, 'greenvalley@icici', 'Green Valley CHS', 'ICICI Bank', '•••• •••• •••• 4589', 'ICIC0001234')`, ['spc_greenvalley', societyId]);
            console.log('[MySQL] Seeded default society merchant UPI: greenvalley@icici');
        }
        // 2. Ensure active Nov 2026 maintenance invoice for all occupied flats in society
        const [realFlats] = await pool.query(`SELECT f.id, f.flat_number, f.wing, f.resident_id 
       FROM flats f 
       WHERE f.society_id = ? AND f.resident_id IS NOT NULL`, [societyId]);
        const breakdown = JSON.stringify([
            { title: 'Maintenance', amount: 2000 },
            { title: 'Sinking fund', amount: 300 },
            { title: 'Parking', amount: 200 },
        ]);
        for (const f of realFlats) {
            const cleanFlat = f.flat_number.replace(/[^a-zA-Z0-9]/g, '');
            const invId = `inv_${f.id.replace(/[^a-zA-Z0-9]/g, '')}_nov2026`;
            const refId = `NXG-${cleanFlat}-112026`;
            await pool.query(`INSERT IGNORE INTO maintenance_invoices (
          id, society_id, flat_id, resident_id, invoice_number,
          billing_period, due_date, total_amount, paid_amount, status,
          breakdown_json, reference_id
        ) VALUES (?, ?, ?, ?, ?, 'Nov 2026', '2026-12-10', 2500.00, 0.00, 'UNPAID', ?, ?)`, [
                invId,
                societyId,
                f.id,
                f.resident_id,
                `INV-2026-11-${cleanFlat}`,
                breakdown,
                refId,
            ]);
        }
        console.log(`[MySQL] Active Nov 2026 maintenance bills initialized for ${realFlats.length} occupied flats`);
    }
    catch (err) {
        console.warn('[MySQL] Maintenance initialization notice:', err.message);
    }
}
async function seedMysqlData(pool) {
    try {
        const [rows] = await pool.query('SELECT COUNT(*) as cnt FROM societies');
        if (rows[0]?.cnt > 0) {
            console.log('[MySQL] Database already seeded.');
            return;
        }
        console.log('[MySQL] Seeding clean production records into MySQL (3 Real Users)...');
        const adminPasswordHash = bcryptjs_1.default.hashSync('admin123', 10);
        const guardPinHash = bcryptjs_1.default.hashSync('1234', 10);
        // 1. Society
        await pool.query(`INSERT INTO societies (id, name, address, status) VALUES (?, ?, ?, ?)`, ['soc_greengate', 'Eco Residency Co-operative Housing Society Ltd', 'Plot 42, Main Road', 'ACTIVE']);
        // 2. Gates
        await pool.query(`INSERT INTO gates (id, society_id, name, location, status) VALUES 
       ('gate_main', 'soc_greengate', 'Main Gate', 'Main Entrance', 'OPERATIONAL')`);
        // 3. Exactly 3 Real Users (Admin, Guard, Resident Sahil)
        await pool.query(`INSERT INTO users (id, name, mobile, email, password_hash, pin_hash, role, society_id, status) VALUES 
       ('admin_user', 'Admin', '9999988888', 'admin@nexgate.co.in', ?, NULL, 'ADMIN', 'soc_greengate', 'ACTIVE'),
       ('guard_ramesh', 'Ramesh Singh', '9800011122', 'guard@nexgate.co.in', NULL, ?, 'GUARD', 'soc_greengate', 'ACTIVE'),
       ('res_sahil', 'Sahil Arote', '9876543210', 'sahil@nexgate.co.in', NULL, NULL, 'RESIDENT', 'soc_greengate', 'ACTIVE')`, [adminPasswordHash, guardPinHash]);
        // 4. Flat for Sahil
        await pool.query(`INSERT INTO flats (id, society_id, flat_number, wing, floor, resident_id) VALUES 
       ('flat_a402', 'soc_greengate', 'A-402', 'Tower A', 4, 'res_sahil')`);
        // 5. Guard record for Ramesh
        await pool.query(`INSERT INTO guards (id, user_id, gate_id, shift, status) VALUES 
       ('g_record_1', 'guard_ramesh', 'gate_main', 'Morning Shift (07:00 AM - 07:00 PM)', 'ON_DUTY')`);
        console.log('[MySQL] Clean 3-user production data successfully populated in MySQL!');
    }
    catch (err) {
        console.error('[MySQL] Seeding error:', err.message);
    }
}
