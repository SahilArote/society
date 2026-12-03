"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AUTO_HIDE_REPORT_THRESHOLD = exports.ALLOWED_REPORT_REASONS = exports.APP_REVIEW_DEMO_OTP = exports.APP_REVIEW_DEMO_MOBILE = void 0;
exports.initDb = initDb;
exports.findUserByMobile = findUserByMobile;
exports.findUserByEmail = findUserByEmail;
exports.findUserById = findUserById;
exports.findGuardByUserId = findGuardByUserId;
exports.findGateById = findGateById;
exports.mapSocietyRow = mapSocietyRow;
exports.findSocietyById = findSocietyById;
exports.findSocietyBySubdomain = findSocietyBySubdomain;
exports.getDefaultSociety = getDefaultSociety;
exports.findActiveSocietiesForRegistration = findActiveSocietiesForRegistration;
exports.findAllSocietiesWithUsage = findAllSocietiesWithUsage;
exports.createSocietyRecord = createSocietyRecord;
exports.updateSocietyStatus = updateSocietyStatus;
exports.updateSociety = updateSociety;
exports.updateSocietyAdminCredentials = updateSocietyAdminCredentials;
exports.findFlatByNumberAndWing = findFlatByNumberAndWing;
exports.findFlatByResidentId = findFlatByResidentId;
exports.findFlatByResidentOrMobile = findFlatByResidentOrMobile;
exports.findFlatById = findFlatById;
exports.findFlatsBySociety = findFlatsBySociety;
exports.createVisitor = createVisitor;
exports.findVisitorById = findVisitorById;
exports.createVisitorRequest = createVisitorRequest;
exports.createVisitorWithRequestTransaction = createVisitorWithRequestTransaction;
exports.findVisitorRequestById = findVisitorRequestById;
exports.findVisitorRequestJoinedById = findVisitorRequestJoinedById;
exports.findVisitorRequestsJoined = findVisitorRequestsJoined;
exports.countVisitorRequestsJoined = countVisitorRequestsJoined;
exports.updateVisitorRequestDecision = updateVisitorRequestDecision;
exports.recordVisitorEntry = recordVisitorEntry;
exports.recordVisitorExit = recordVisitorExit;
exports.createNotification = createNotification;
exports.findNotificationsByRecipient = findNotificationsByRecipient;
exports.createAuditLog = createAuditLog;
exports.saveOtpRecord = saveOtpRecord;
exports.verifyOtpRecord = verifyOtpRecord;
exports.getFlatsHierarchy = getFlatsHierarchy;
exports.createResidentRegistration = createResidentRegistration;
exports.findResidentRegistrationById = findResidentRegistrationById;
exports.findLatestRegistrationByMobile = findLatestRegistrationByMobile;
exports.findResidentRegistrations = findResidentRegistrations;
exports.approveResidentRegistration = approveResidentRegistration;
exports.rejectResidentRegistration = rejectResidentRegistration;
exports.findGatesBySociety = findGatesBySociety;
exports.toggleGateStatus = toggleGateStatus;
exports.findGuardsWithDetails = findGuardsWithDetails;
exports.createGuardRecord = createGuardRecord;
exports.updateGuardRecord = updateGuardRecord;
exports.deleteGuardRecord = deleteGuardRecord;
exports.findFlatsWithResidents = findFlatsWithResidents;
exports.createFlatRecord = createFlatRecord;
exports.findAdminVisitorLogs = findAdminVisitorLogs;
exports.updateVisitorStatusByAdmin = updateVisitorStatusByAdmin;
exports.findFamilyMembersByResident = findFamilyMembersByResident;
exports.createFamilyMember = createFamilyMember;
exports.deleteFamilyMember = deleteFamilyMember;
exports.findVehiclesByResident = findVehiclesByResident;
exports.createVehicle = createVehicle;
exports.deleteVehicle = deleteVehicle;
exports.deleteVisitorLogByAdmin = deleteVisitorLogByAdmin;
exports.deleteFlatByAdmin = deleteFlatByAdmin;
exports.deleteResidentAccount = deleteResidentAccount;
exports.deleteResidentByAdmin = deleteResidentByAdmin;
exports.findActiveFamilyMemberByPhone = findActiveFamilyMemberByPhone;
exports.getOrCreateUserForFamilyMember = getOrCreateUserForFamilyMember;
exports.ensureVisitorInvitesTable = ensureVisitorInvitesTable;
exports.generateUniquePassCode = generateUniquePassCode;
exports.createVisitorInvite = createVisitorInvite;
exports.findInvitesByResident = findInvitesByResident;
exports.findInviteByCode = findInviteByCode;
exports.markInviteAsUsed = markInviteAsUsed;
exports.cancelVisitorInvite = cancelVisitorInvite;
exports.ensureServicesAndCommunityTables = ensureServicesAndCommunityTables;
exports.getSocietyServices = getSocietyServices;
exports.getSocietyServiceById = getSocietyServiceById;
exports.createSocietyService = createSocietyService;
exports.deleteSocietyService = deleteSocietyService;
exports.getLostFoundItems = getLostFoundItems;
exports.getLostFoundItemById = getLostFoundItemById;
exports.createLostFoundItem = createLostFoundItem;
exports.updateLostFoundStatus = updateLostFoundStatus;
exports.deleteLostFoundItem = deleteLostFoundItem;
exports.getSocietyEvents = getSocietyEvents;
exports.getSocietyEventById = getSocietyEventById;
exports.registerForEvent = registerForEvent;
exports.cancelEventRegistration = cancelEventRegistration;
exports.createSocietyEvent = createSocietyEvent;
exports.updateSocietyEvent = updateSocietyEvent;
exports.deleteSocietyEvent = deleteSocietyEvent;
exports._resetCommunityModerationInMemoryState = _resetCommunityModerationInMemoryState;
exports._seedInMemoryLostFoundForTest = _seedInMemoryLostFoundForTest;
exports.validateUgcText = validateUgcText;
exports.createContentReport = createContentReport;
exports.blockResidentUser = blockResidentUser;
exports.unblockResidentUser = unblockResidentUser;
exports.getBlockedUsersForResident = getBlockedUsersForResident;
exports.getAdminContentReports = getAdminContentReports;
exports.resolveContentReportByAdmin = resolveContentReportByAdmin;
exports.getModerationActions = getModerationActions;
const uuid_1 = require("uuid");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const mysql_1 = require("./mysql");
Object.defineProperty(exports, "APP_REVIEW_DEMO_MOBILE", { enumerable: true, get: function () { return mysql_1.APP_REVIEW_DEMO_MOBILE; } });
Object.defineProperty(exports, "APP_REVIEW_DEMO_OTP", { enumerable: true, get: function () { return mysql_1.APP_REVIEW_DEMO_OTP; } });
const subscription_1 = require("../utils/subscription");
const photoStorageService_1 = require("../services/photoStorageService");
const auth_1 = require("../middleware/auth");
async function initDb() {
    await (0, mysql_1.runMysqlMigrations)();
}
// -------------------------------------------------------------
// USER QUERIES
// -------------------------------------------------------------
async function findUserByMobile(mobile) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
    if (cleanMobile.length < 6) {
        const [rows] = await pool.query('SELECT * FROM users WHERE mobile = ? OR id = ? LIMIT 1', [mobile, mobile]);
        if (!rows[0])
            return null;
        const r = rows[0];
        return {
            id: r.id,
            name: r.name,
            mobile: r.mobile,
            email: r.email,
            passwordHash: r.password_hash,
            pinHash: r.pin_hash,
            role: r.role,
            societyId: r.society_id,
            status: r.status,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
        };
    }
    const [rows] = await pool.query(`SELECT * FROM users 
     WHERE mobile = ? 
        OR mobile LIKE ? 
        OR REPLACE(REPLACE(REPLACE(mobile, ' ', ''), '-', ''), '+91', '') = ?
     ORDER BY (status = 'ACTIVE') DESC, created_at DESC 
     LIMIT 1`, [mobile, `%${cleanMobile}`, cleanMobile]);
    if (!rows[0])
        return null;
    const r = rows[0];
    return {
        id: r.id,
        name: r.name,
        mobile: r.mobile,
        email: r.email,
        passwordHash: r.password_hash,
        pinHash: r.pin_hash,
        role: r.role,
        societyId: r.society_id,
        status: r.status,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
    };
}
async function findUserByEmail(email) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email.trim().toLowerCase()]);
    if (!rows[0])
        return null;
    const r = rows[0];
    return {
        id: r.id,
        name: r.name,
        mobile: r.mobile,
        email: r.email,
        passwordHash: r.password_hash,
        pinHash: r.pin_hash,
        role: r.role,
        societyId: r.society_id,
        status: r.status,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
    };
}
async function findUserById(id) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
    if (!rows[0])
        return null;
    const r = rows[0];
    return {
        id: r.id,
        name: r.name,
        mobile: r.mobile,
        email: r.email,
        passwordHash: r.password_hash,
        pinHash: r.pin_hash,
        role: r.role,
        societyId: r.society_id,
        status: r.status,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
    };
}
// -------------------------------------------------------------
// GUARD QUERIES
// -------------------------------------------------------------
async function findGuardByUserId(userId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const [rows] = await pool.query('SELECT * FROM guards WHERE user_id = ? LIMIT 1', [userId]);
    if (!rows[0])
        return null;
    const r = rows[0];
    return {
        id: r.id,
        userId: r.user_id,
        gateId: r.gate_id,
        shift: r.shift,
        status: r.status,
    };
}
// -------------------------------------------------------------
// GATE & SOCIETY QUERIES
// -------------------------------------------------------------
async function findGateById(gateId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const [rows] = await pool.query('SELECT * FROM gates WHERE id = ? LIMIT 1', [gateId]);
    if (!rows[0])
        return null;
    const r = rows[0];
    return {
        id: r.id,
        societyId: r.society_id,
        name: r.name,
        location: r.location,
        status: r.status,
    };
}
function mapSocietyRow(r) {
    return {
        id: r.id,
        name: r.name,
        subdomain: r.subdomain || null,
        address: r.address,
        city: r.city || null,
        state: r.state || null,
        pincode: r.pincode || null,
        contactEmail: r.contact_email || null,
        contactPhone: r.contact_phone || null,
        logoUrl: r.logo_url || null,
        upiId: r.upi_id || null,
        maintenanceAmount: r.maintenance_amount !== null && r.maintenance_amount !== undefined ? Number(r.maintenance_amount) : 0,
        maintenanceDueDay: r.maintenance_due_day !== null && r.maintenance_due_day !== undefined ? Number(r.maintenance_due_day) : 5,
        planName: r.plan_name || 'STANDARD_1_DEVICE',
        maxDevices: r.max_devices !== null && r.max_devices !== undefined ? Number(r.max_devices) : 1,
        planAmount: r.plan_amount !== null && r.plan_amount !== undefined ? Number(r.plan_amount) : 1999,
        billingCycle: r.billing_cycle || 'MONTHLY',
        subscriptionStatus: r.subscription_status || 'TRIAL',
        subscriptionExpiresAt: r.subscription_expires_at || null,
        trialEndsAt: r.trial_ends_at || null,
        status: r.status,
        createdAt: r.created_at,
        updatedAt: r.updated_at || null,
    };
}
async function findSocietyById(societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const [rows] = await pool.query('SELECT * FROM societies WHERE id = ? LIMIT 1', [societyId]);
    if (!rows[0])
        return null;
    return mapSocietyRow(rows[0]);
}
async function findSocietyBySubdomain(subdomain) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const cleanSub = String(subdomain).trim().toLowerCase();
    const [rows] = await pool.query('SELECT * FROM societies WHERE LOWER(subdomain) = ? LIMIT 1', [cleanSub]);
    if (!rows[0])
        return null;
    return mapSocietyRow(rows[0]);
}
async function getDefaultSociety() {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const [rows] = await pool.query('SELECT * FROM societies ORDER BY created_at ASC LIMIT 1');
    if (!rows[0])
        return null;
    return mapSocietyRow(rows[0]);
}
async function findActiveSocietiesForRegistration() {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return [];
    const [rows] = await pool.query(`SELECT * FROM societies WHERE UPPER(COALESCE(status, 'ACTIVE')) != 'INACTIVE' ORDER BY (id = 'soc_greengate') DESC, created_at ASC`);
    return (rows || [])
        .filter((r) => !(0, subscription_1.computeSocietySubscriptionStatus)(r).isSuspended)
        .map((r) => ({
        id: r.id,
        name: r.name,
        city: r.city || null,
        state: r.state || null,
    }));
}
async function findAllSocietiesWithUsage() {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return [];
    const [rows] = await pool.query(`
    SELECT s.*,
      COALESCE(g.total_gates, 0) AS total_gates,
      COALESCE(gd.total_guards, 0) AS total_guards,
      COALESCE(fl.total_flats, 0) AS total_flats,
      COALESCE(res.total_residents, 0) AS total_residents,
      u.id AS admin_id,
      u.name AS admin_name,
      u.email AS admin_email,
      u.mobile AS admin_mobile
    FROM societies s
    LEFT JOIN (SELECT society_id, COUNT(*) AS total_gates FROM gates GROUP BY society_id) g ON s.id = g.society_id
    LEFT JOIN (SELECT u2.society_id, COUNT(*) AS total_guards FROM guards g2 JOIN users u2 ON g2.user_id = u2.id GROUP BY u2.society_id) gd ON s.id = gd.society_id
    LEFT JOIN (SELECT society_id, COUNT(*) AS total_flats FROM flats GROUP BY society_id) fl ON s.id = fl.society_id
    LEFT JOIN (SELECT society_id, COUNT(*) AS total_residents FROM users WHERE role = 'RESIDENT' GROUP BY society_id) res ON s.id = res.society_id
    LEFT JOIN (
      SELECT u1.id, u1.society_id, u1.name, u1.email, u1.mobile
      FROM users u1
      INNER JOIN (
        SELECT society_id, MIN(id) AS min_id
        FROM users
        WHERE role = 'ADMIN'
        GROUP BY society_id
      ) u2 ON u1.id = u2.min_id
    ) u ON s.id = u.society_id
    ORDER BY s.created_at DESC
  `);
    return rows.map((r) => {
        const mapped = mapSocietyRow(r);
        const subInfo = (0, subscription_1.computeSocietySubscriptionStatus)(mapped);
        const hasAdmin = Boolean(r.admin_id || r.admin_name || r.admin_email || r.admin_mobile || r.contact_email);
        return {
            ...mapped,
            subscription: subInfo,
            totalGates: Number(r.total_gates || 0),
            totalGuards: Number(r.total_guards || 0),
            activeDevices: Number(r.total_guards || 0),
            totalFlats: Number(r.total_flats || 0),
            totalResidents: Number(r.total_residents || 0),
            admin: hasAdmin ? {
                id: r.admin_id || null,
                name: r.admin_name || 'Society Admin',
                email: r.admin_email || r.contact_email || null,
                mobile: r.admin_mobile || r.contact_phone || null,
            } : null,
        };
    });
}
async function createSocietyRecord(data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        throw new Error('Database pool unavailable');
    const societyId = data.id || ('soc_' + (0, uuid_1.v4)().replace(/-/g, '').slice(0, 12));
    const plan = (0, subscription_1.normalizePlan)(data.planName, data.maxDevices);
    await pool.query(`
    INSERT INTO societies (
      id, name, subdomain, address, city, state, pincode, contact_email, contact_phone,
      logo_url, upi_id, maintenance_amount, maintenance_due_day, plan_name, max_devices,
      plan_amount, billing_cycle, subscription_status, trial_ends_at, subscription_expires_at, status
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
      COALESCE(?, DATE_ADD(NOW(), INTERVAL 30 DAY)),
      COALESCE(?, DATE_ADD(NOW(), INTERVAL 30 DAY)),
      ?
    )
  `, [
        societyId,
        data.name.trim(),
        data.subdomain ? data.subdomain.trim().toLowerCase() : null,
        data.address.trim(),
        data.city?.trim() || null,
        data.state?.trim() || null,
        data.pincode?.trim() || null,
        data.contactEmail?.trim().toLowerCase() || null,
        data.contactPhone?.trim() || null,
        data.logoUrl?.trim() || null,
        data.upiId?.trim() || null,
        data.maintenanceAmount || 0,
        data.maintenanceDueDay || 5,
        plan.code,
        plan.devices,
        data.planAmount || plan.monthlyPrice,
        data.billingCycle || 'MONTHLY',
        data.subscriptionStatus || 'TRIAL',
        data.trialEndsAt || null,
        data.subscriptionExpiresAt || null,
        data.status || 'ACTIVE',
    ]);
    const created = await findSocietyById(societyId);
    return created;
}
async function updateSocietyStatus(societyId, status) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    await pool.query('UPDATE societies SET status = ?, updated_at = NOW() WHERE id = ?', [status.toUpperCase(), societyId]);
    return findSocietyById(societyId);
}
async function updateSociety(societyId, data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const updates = [];
    const params = [];
    const fieldMap = {
        name: 'name',
        subdomain: 'subdomain',
        address: 'address',
        city: 'city',
        state: 'state',
        pincode: 'pincode',
        contactEmail: 'contact_email',
        contactPhone: 'contact_phone',
        logoUrl: 'logo_url',
        upiId: 'upi_id',
        maintenanceAmount: 'maintenance_amount',
        maintenanceDueDay: 'maintenance_due_day',
        planName: 'plan_name',
        maxDevices: 'max_devices',
        planAmount: 'plan_amount',
        billingCycle: 'billing_cycle',
        subscriptionStatus: 'subscription_status',
        trialEndsAt: 'trial_ends_at',
        subscriptionExpiresAt: 'subscription_expires_at',
        status: 'status',
    };
    for (const [key, col] of Object.entries(fieldMap)) {
        if (data[key] !== undefined) {
            updates.push(`${col} = ?`);
            params.push(data[key]);
        }
    }
    if (updates.length > 0) {
        updates.push('updated_at = NOW()');
        params.push(societyId);
        await pool.query(`UPDATE societies SET ${updates.join(', ')} WHERE id = ?`, params);
    }
    return findSocietyById(societyId);
}
async function updateSocietyAdminCredentials(societyId, data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        throw new Error('Database pool unavailable');
    // Find existing admin for this society
    const [admins] = await pool.query('SELECT * FROM users WHERE society_id = ? AND role = "ADMIN" ORDER BY created_at ASC LIMIT 1', [societyId]);
    const admin = admins[0] || null;
    // Clean email
    let cleanEmail = null;
    if (data.email !== undefined) {
        cleanEmail = data.email && data.email.trim() ? data.email.trim().toLowerCase() : null;
        if (cleanEmail) {
            const [existing] = await pool.query('SELECT id FROM users WHERE LOWER(email) = ? AND id != ? LIMIT 1', [cleanEmail, admin ? admin.id : '']);
            if (existing.length > 0) {
                throw new Error(`Email '${cleanEmail}' is already registered to another account.`);
            }
        }
    }
    // Clean mobile
    let cleanMobile = null;
    if (data.mobile !== undefined) {
        const rawDigits = String(data.mobile).replace(/\D/g, '');
        if (rawDigits.length > 0) {
            cleanMobile = rawDigits.slice(-10);
            if (cleanMobile.length < 10) {
                throw new Error('Mobile number must be a valid 10-digit number');
            }
            const [existingMobile] = await pool.query('SELECT id FROM users WHERE mobile = ? AND id != ? LIMIT 1', [cleanMobile, admin ? admin.id : '']);
            if (existingMobile.length > 0) {
                throw new Error(`Mobile number '${cleanMobile}' is already assigned to another user account.`);
            }
        }
    }
    // Password hash
    let pwdHash = null;
    if (data.password !== undefined && data.password !== null && String(data.password).trim() !== '') {
        const trimmed = String(data.password).trim();
        if (trimmed.length < 6) {
            throw new Error('Password must be at least 6 characters long');
        }
        pwdHash = bcryptjs_1.default.hashSync(trimmed, 10);
    }
    if (admin) {
        const updates = [];
        const params = [];
        if (cleanEmail !== null) {
            updates.push('email = ?');
            params.push(cleanEmail);
        }
        if (pwdHash) {
            updates.push('password_hash = ?');
            params.push(pwdHash);
        }
        if (data.name && data.name.trim()) {
            updates.push('name = ?');
            params.push(data.name.trim());
        }
        if (cleanMobile && cleanMobile.length === 10) {
            updates.push('mobile = ?');
            params.push(cleanMobile);
        }
        if (updates.length > 0) {
            updates.push('updated_at = NOW()');
            params.push(admin.id);
            await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
        }
        // Also update society contact_email / contact_phone if updated
        if (cleanEmail) {
            await pool.query('UPDATE societies SET contact_email = ? WHERE id = ?', [cleanEmail, societyId]);
        }
        if (cleanMobile && cleanMobile.length === 10) {
            await pool.query('UPDATE societies SET contact_phone = ? WHERE id = ?', [cleanMobile, societyId]);
        }
        const [updatedAdmin] = await pool.query('SELECT id, name, email, mobile FROM users WHERE id = ?', [admin.id]);
        return updatedAdmin[0];
    }
    else {
        // Create new admin user for this society
        const adminId = 'adm_' + (0, uuid_1.v4)().replace(/-/g, '').slice(0, 12);
        const finalName = data.name?.trim() || 'Society Admin';
        const finalMobile = cleanMobile && cleanMobile.length === 10 ? cleanMobile : ('9' + Math.floor(100000000 + Math.random() * 900000000));
        const finalHash = pwdHash || bcryptjs_1.default.hashSync('admin123', 10);
        await pool.query('INSERT INTO users (id, name, mobile, email, password_hash, role, society_id, status) VALUES (?, ?, ?, ?, ?, "ADMIN", ?, "ACTIVE")', [adminId, finalName, finalMobile, cleanEmail, finalHash, societyId]);
        if (cleanEmail) {
            await pool.query('UPDATE societies SET contact_email = ? WHERE id = ?', [cleanEmail, societyId]);
        }
        if (cleanMobile) {
            await pool.query('UPDATE societies SET contact_phone = ? WHERE id = ?', [cleanMobile, societyId]);
        }
        return {
            id: adminId,
            name: finalName,
            email: cleanEmail,
            mobile: finalMobile,
        };
    }
}
// -------------------------------------------------------------
// FLAT QUERIES
// -------------------------------------------------------------
async function findFlatByNumberAndWing(societyId, flatNumber, wing) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const cleanFlat = flatNumber.trim();
    // 1. Try matching with flexible wing name (extracting wing letter e.g. 'A' from 'Wing A' or 'Tower A')
    if (wing && wing.trim()) {
        const cleanWing = wing.trim();
        const wingLetter = cleanWing.replace(/^(Wing|Tower)\s*/i, '').trim();
        const query = `
      SELECT f.*, u.name as res_name, u.mobile as res_mobile 
      FROM flats f 
      LEFT JOIN users u ON f.resident_id = u.id 
      WHERE f.society_id = ? 
        AND UPPER(f.flat_number) = UPPER(?) 
        AND (
          LOWER(f.wing) = LOWER(?) 
          OR f.wing LIKE ? 
          OR LOWER(?) LIKE CONCAT('%', LOWER(f.wing), '%')
        )
      LIMIT 1
    `;
        const [rows] = await pool.query(query, [societyId, cleanFlat, cleanWing, `%${wingLetter}%`, cleanWing]);
        if (rows && rows[0]) {
            const r = rows[0];
            return {
                id: r.id,
                societyId: r.society_id,
                flatNumber: r.flat_number,
                wing: r.wing,
                floor: r.floor,
                residentId: r.resident_id,
                residentName: r.res_name,
                residentMobile: r.res_mobile,
            };
        }
    }
    // 2. Fallback: match by flatNumber alone within the society
    const fallbackQuery = `
    SELECT f.*, u.name as res_name, u.mobile as res_mobile 
    FROM flats f 
    LEFT JOIN users u ON f.resident_id = u.id 
    WHERE f.society_id = ? AND UPPER(f.flat_number) = UPPER(?)
    LIMIT 1
  `;
    const [fbRows] = await pool.query(fallbackQuery, [societyId, cleanFlat]);
    if (fbRows && fbRows[0]) {
        const r = fbRows[0];
        return {
            id: r.id,
            societyId: r.society_id,
            flatNumber: r.flat_number,
            wing: r.wing,
            floor: r.floor,
            residentId: r.resident_id,
            residentName: r.res_name,
            residentMobile: r.res_mobile,
        };
    }
    return null;
}
async function findFlatByResidentId(residentId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    try {
        const [rows] = await pool.query('SELECT * FROM flats WHERE resident_id = ? LIMIT 1', [residentId]);
        if (rows && rows.length > 0) {
            const r = rows[0];
            return {
                id: r.id,
                societyId: r.society_id,
                flatNumber: r.flat_number,
                wing: r.wing,
                floor: r.floor,
                residentId: r.resident_id,
            };
        }
    }
    catch (err) {
        console.warn('[DB] Notice resolving flat:', err.message);
    }
    return null;
}
async function findFlatByResidentOrMobile(residentId, mobile) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    try {
        // 1. Direct resident_id match
        const [rows] = await pool.query('SELECT * FROM flats WHERE resident_id = ? LIMIT 1', [residentId]);
        if (rows && rows.length > 0) {
            const r = rows[0];
            return {
                id: r.id,
                societyId: r.society_id,
                flatNumber: r.flat_number,
                wing: r.wing,
                floor: r.floor,
                residentId: r.resident_id,
            };
        }
        // 2. Mobile lookup via users table join
        if (mobile) {
            const cleanDigits = mobile.replace(/\D/g, '').slice(-10);
            const [uRows] = await pool.query(`SELECT f.* FROM flats f 
         JOIN users u ON f.resident_id = u.id 
         WHERE u.mobile = ? OR u.mobile LIKE ? LIMIT 1`, [cleanDigits, `%${cleanDigits}`]);
            if (uRows && uRows.length > 0) {
                const r = uRows[0];
                return {
                    id: r.id,
                    societyId: r.society_id,
                    flatNumber: r.flat_number,
                    wing: r.wing,
                    floor: r.floor,
                    residentId: r.resident_id,
                };
            }
        }
    }
    catch (err) {
        console.warn('[DB] Notice resolving flat by resident or mobile:', err.message);
    }
    return null;
}
async function findFlatById(flatId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const [rows] = await pool.query('SELECT * FROM flats WHERE id = ? LIMIT 1', [flatId]);
    if (!rows[0])
        return null;
    const r = rows[0];
    return {
        id: r.id,
        societyId: r.society_id,
        flatNumber: r.flat_number,
        wing: r.wing,
        floor: r.floor,
        residentId: r.resident_id,
    };
}
async function findFlatsBySociety(societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return [];
    const [rows] = await pool.query(`SELECT f.*, u.name as res_name, u.mobile as res_mobile 
     FROM flats f 
     LEFT JOIN users u ON f.resident_id = u.id 
     WHERE f.society_id = ? 
     ORDER BY f.wing, f.flat_number`, [societyId]);
    return rows.map((r) => ({
        id: r.id,
        societyId: r.society_id,
        flatNumber: r.flat_number,
        wing: r.wing,
        floor: r.floor,
        residentId: r.resident_id,
        residentName: r.res_name,
        residentMobile: r.res_mobile,
    }));
}
// -------------------------------------------------------------
// VISITOR & VISITOR REQUEST QUERIES
// -------------------------------------------------------------
async function createVisitor(data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        throw new Error('Database pool unavailable');
    const safeName = (data.name || 'Visitor').trim().slice(0, 250);
    const safeMobile = data.mobile ? data.mobile.trim().slice(0, 30) : null;
    const safePurpose = (data.purpose || 'personal').trim().slice(0, 250);
    const safeVisitorType = (data.visitorType || 'guest').trim().slice(0, 60);
    const safeVehicle = data.vehicleNumber ? data.vehicleNumber.trim().slice(0, 60) : null;
    const safeCompany = data.deliveryCompany ? data.deliveryCompany.trim().slice(0, 120) : null;
    await pool.query(`INSERT INTO visitors (id, name, mobile, purpose, visitor_type, photo_key, photo_storage_type, photo_mime_type, photo_url, thumb_url, vehicle_number, delivery_company) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
        data.id,
        safeName,
        safeMobile,
        safePurpose,
        safeVisitorType,
        data.photoKey || null,
        data.photoStorageType || 'VAULT',
        data.photoMimeType || 'image/jpeg',
        data.photoUrl || null,
        data.thumbUrl || null,
        safeVehicle,
        safeCompany,
    ]);
    return {
        ...data,
        createdAt: new Date().toISOString(),
    };
}
async function findVisitorById(id) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const [rows] = await pool.query('SELECT * FROM visitors WHERE id = ? LIMIT 1', [id]);
    if (!rows[0])
        return null;
    const r = rows[0];
    return {
        id: r.id,
        name: r.name,
        mobile: r.mobile,
        purpose: r.purpose,
        visitorType: r.visitor_type,
        photoKey: r.photo_key,
        photoStorageType: r.photo_storage_type,
        photoMimeType: r.photo_mime_type,
        photoUrl: r.photo_url,
        thumbUrl: r.thumb_url,
        vehicleNumber: r.vehicle_number,
        deliveryCompany: r.delivery_company,
        createdAt: r.created_at,
    };
}
async function createVisitorRequest(data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        throw new Error('Database pool unavailable');
    await pool.query(`INSERT INTO visitor_requests (id, society_id, visitor_id, resident_id, flat_id, guard_id, gate_id, status) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [
        data.id,
        data.societyId,
        data.visitorId,
        data.residentId,
        data.flatId,
        data.guardId,
        data.gateId,
        data.status,
    ]);
    return {
        ...data,
        requestedAt: new Date().toISOString(),
    };
}
async function createVisitorWithRequestTransaction(visitorData, requestData) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        throw new Error('Database pool unavailable');
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        await connection.query(`INSERT INTO visitors (id, name, mobile, purpose, visitor_type, photo_key, photo_storage_type, photo_mime_type, photo_url, thumb_url, vehicle_number, delivery_company) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
            visitorData.id,
            visitorData.name,
            visitorData.mobile || null,
            visitorData.purpose,
            visitorData.visitorType,
            visitorData.photoKey || null,
            visitorData.photoStorageType || 'VAULT',
            visitorData.photoMimeType || 'image/jpeg',
            visitorData.photoUrl || null,
            visitorData.thumbUrl || null,
            visitorData.vehicleNumber || null,
            visitorData.deliveryCompany || null,
        ]);
        const now = new Date();
        const entryTimeVal = requestData.entryTime !== undefined
            ? requestData.entryTime
            : (requestData.status === 'INSIDE' ? now : null);
        await connection.query(`INSERT INTO visitor_requests (id, society_id, visitor_id, resident_id, flat_id, guard_id, gate_id, status, requested_at, entry_time) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
            requestData.id,
            requestData.societyId,
            visitorData.id,
            requestData.residentId,
            requestData.flatId,
            requestData.guardId,
            requestData.gateId,
            requestData.status,
            now,
            entryTimeVal,
        ]);
        await connection.commit();
        const isoNow = now.toISOString();
        return {
            visitor: { ...visitorData, createdAt: isoNow },
            request: {
                ...requestData,
                visitorId: visitorData.id,
                requestedAt: isoNow,
                entryTime: entryTimeVal instanceof Date ? entryTimeVal.toISOString() : (entryTimeVal || null),
            },
        };
    }
    catch (err) {
        await connection.rollback();
        throw err;
    }
    finally {
        connection.release();
    }
}
async function findVisitorRequestById(id) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const [rows] = await pool.query('SELECT * FROM visitor_requests WHERE id = ? LIMIT 1', [id]);
    if (!rows[0])
        return null;
    const r = rows[0];
    return {
        id: r.id,
        societyId: r.society_id,
        visitorId: r.visitor_id,
        residentId: r.resident_id,
        flatId: r.flat_id,
        guardId: r.guard_id,
        gateId: r.gate_id,
        status: r.status,
        requestedAt: r.requested_at instanceof Date ? r.requested_at.toISOString() : (r.requested_at ? new Date(r.requested_at).toISOString() : r.requested_at),
        respondedAt: r.responded_at instanceof Date ? r.responded_at.toISOString() : (r.responded_at ? new Date(r.responded_at).toISOString() : r.responded_at),
        responseBy: r.response_by,
        rejectionReason: r.rejection_reason,
        entryTime: r.entry_time instanceof Date ? r.entry_time.toISOString() : (r.entry_time ? new Date(r.entry_time).toISOString() : null),
        exitTime: r.exit_time instanceof Date ? r.exit_time.toISOString() : (r.exit_time ? new Date(r.exit_time).toISOString() : null),
    };
}
async function findVisitorRequestJoinedById(id) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const query = `
    SELECT 
      vr.id,
      vr.society_id as societyId,
      vr.guard_id as guardId,
      vr.gate_id as gateId,
      vr.status,
      vr.requested_at as requestedAt,
      vr.responded_at as respondedAt,
      vr.response_by as responseBy,
      vr.rejection_reason as rejectionReason,
      vr.entry_time as entryTime,
      vr.exit_time as exitTime,
      v.id as visitorId,
      v.name as visitorName,
      v.mobile as visitorMobile,
      v.purpose as purpose,
      v.visitor_type as visitorType,
      v.photo_key as photoKey,
      v.photo_storage_type as photoStorageType,
      v.photo_url as photoUrl,
      v.thumb_url as thumbUrl,
      v.vehicle_number as vehicleNumber,
      v.delivery_company as deliveryCompany,
      f.id as flatId,
      f.flat_number as flatNumber,
      f.wing as buildingWing,
      u_res.id as residentId,
      u_res.name as residentName,
      u_res.mobile as residentMobile,
      u_res.mobile as residentPhone,
      u_grd.name as guardName,
      g.name as gateName
    FROM visitor_requests vr
    INNER JOIN visitors v ON vr.visitor_id = v.id
    LEFT JOIN flats f ON vr.flat_id = f.id
    LEFT JOIN users u_res ON vr.resident_id = u_res.id
    LEFT JOIN users u_grd ON vr.guard_id = u_grd.id
    LEFT JOIN gates g ON vr.gate_id = g.id
    WHERE vr.id = ?
    LIMIT 1
  `;
    const [rows] = await pool.query(query, [id]);
    if (!rows || rows.length === 0)
        return null;
    const r = rows[0];
    return {
        ...r,
        requestedAt: r.requestedAt instanceof Date ? r.requestedAt.toISOString() : (r.requestedAt ? new Date(r.requestedAt).toISOString() : r.requestedAt),
        respondedAt: r.respondedAt instanceof Date ? r.respondedAt.toISOString() : (r.respondedAt ? new Date(r.respondedAt).toISOString() : r.respondedAt),
        entryTime: r.entryTime instanceof Date ? r.entryTime.toISOString() : (r.entryTime ? new Date(r.entryTime).toISOString() : null),
        exitTime: r.exitTime instanceof Date ? r.exitTime.toISOString() : (r.exitTime ? new Date(r.exitTime).toISOString() : null),
    };
}
async function findVisitorRequestsJoined(filters) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return [];
    let query = `
    SELECT 
      vr.id,
      vr.society_id as societyId,
      vr.guard_id as guardId,
      vr.gate_id as gateId,
      vr.status,
      vr.requested_at as requestedAt,
      vr.responded_at as respondedAt,
      vr.response_by as responseBy,
      vr.rejection_reason as rejectionReason,
      vr.entry_time as entryTime,
      vr.exit_time as exitTime,
      v.id as visitorId,
      v.name as visitorName,
      v.mobile as visitorMobile,
      v.purpose as purpose,
      v.visitor_type as visitorType,
      v.photo_key as photoKey,
      v.photo_storage_type as photoStorageType,
      v.photo_url as photoUrl,
      v.thumb_url as thumbUrl,
      v.vehicle_number as vehicleNumber,
      v.delivery_company as deliveryCompany,
      f.id as flatId,
      f.flat_number as flatNumber,
      f.wing as buildingWing,
      u_res.id as residentId,
      u_res.name as residentName,
      u_grd.name as guardName,
      g.name as gateName
    FROM visitor_requests vr
    INNER JOIN visitors v ON vr.visitor_id = v.id
    INNER JOIN flats f ON vr.flat_id = f.id
    INNER JOIN users u_res ON vr.resident_id = u_res.id
    INNER JOIN users u_grd ON vr.guard_id = u_grd.id
    INNER JOIN gates g ON vr.gate_id = g.id
    WHERE vr.society_id = ?
  `;
    const params = [filters.societyId];
    if (filters.flatId) {
        query += ' AND vr.flat_id = ?';
        params.push(filters.flatId);
    }
    else if (filters.residentId) {
        query += ' AND vr.resident_id = ?';
        params.push(filters.residentId);
    }
    if (filters.guardId) {
        query += ' AND vr.guard_id = ?';
        params.push(filters.guardId);
    }
    if (filters.status) {
        query += ' AND vr.status = ?';
        params.push(filters.status);
    }
    if (filters.startDate && filters.endDate) {
        query += ' AND ((vr.requested_at >= ? AND vr.requested_at <= ?) OR (vr.entry_time >= ? AND vr.entry_time <= ?) OR (vr.exit_time >= ? AND vr.exit_time <= ?))';
        params.push(filters.startDate, filters.endDate, filters.startDate, filters.endDate, filters.startDate, filters.endDate);
    }
    else if (filters.startDate) {
        query += ' AND (vr.requested_at >= ? OR vr.entry_time >= ? OR vr.exit_time >= ?)';
        params.push(filters.startDate, filters.startDate, filters.startDate);
    }
    else if (filters.endDate) {
        query += ' AND vr.requested_at <= ?';
        params.push(filters.endDate);
    }
    if (filters.search && filters.search.trim()) {
        const s = `%${filters.search.trim()}%`;
        query += ' AND (v.name LIKE ? OR v.mobile LIKE ? OR f.flat_number LIKE ? OR u_res.name LIKE ? OR v.vehicle_number LIKE ?)';
        params.push(s, s, s, s, s);
    }
    query += ' ORDER BY vr.requested_at DESC';
    if (filters.limit) {
        query += ' LIMIT ?';
        params.push(Number(filters.limit));
        if (filters.offset !== undefined) {
            query += ' OFFSET ?';
            params.push(Number(filters.offset));
        }
        else if (filters.page && filters.page > 1) {
            const offset = (Number(filters.page) - 1) * Number(filters.limit);
            query += ' OFFSET ?';
            params.push(offset);
        }
    }
    const [rows] = await pool.query(query, params);
    return rows.map((r) => ({
        ...r,
        requestedAt: r.requestedAt instanceof Date ? r.requestedAt.toISOString() : (r.requestedAt ? new Date(r.requestedAt).toISOString() : r.requestedAt),
        respondedAt: r.respondedAt instanceof Date ? r.respondedAt.toISOString() : (r.respondedAt ? new Date(r.respondedAt).toISOString() : r.respondedAt),
        entryTime: r.entryTime instanceof Date ? r.entryTime.toISOString() : (r.entryTime ? new Date(r.entryTime).toISOString() : null),
        exitTime: r.exitTime instanceof Date ? r.exitTime.toISOString() : (r.exitTime ? new Date(r.exitTime).toISOString() : null),
    }));
}
async function countVisitorRequestsJoined(filters) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return 0;
    let query = `
    SELECT COUNT(*) as total
    FROM visitor_requests vr
    INNER JOIN visitors v ON vr.visitor_id = v.id
    INNER JOIN flats f ON vr.flat_id = f.id
    INNER JOIN users u_res ON vr.resident_id = u_res.id
    INNER JOIN users u_grd ON vr.guard_id = u_grd.id
    INNER JOIN gates g ON vr.gate_id = g.id
    WHERE vr.society_id = ?
  `;
    const params = [filters.societyId];
    if (filters.flatId) {
        query += ' AND vr.flat_id = ?';
        params.push(filters.flatId);
    }
    else if (filters.residentId) {
        query += ' AND vr.resident_id = ?';
        params.push(filters.residentId);
    }
    if (filters.guardId) {
        query += ' AND vr.guard_id = ?';
        params.push(filters.guardId);
    }
    if (filters.status) {
        query += ' AND vr.status = ?';
        params.push(filters.status);
    }
    if (filters.startDate && filters.endDate) {
        query += ' AND ((vr.requested_at >= ? AND vr.requested_at <= ?) OR (vr.entry_time >= ? AND vr.entry_time <= ?) OR (vr.exit_time >= ? AND vr.exit_time <= ?))';
        params.push(filters.startDate, filters.endDate, filters.startDate, filters.endDate, filters.startDate, filters.endDate);
    }
    else if (filters.startDate) {
        query += ' AND (vr.requested_at >= ? OR vr.entry_time >= ? OR vr.exit_time >= ?)';
        params.push(filters.startDate, filters.startDate, filters.startDate);
    }
    else if (filters.endDate) {
        query += ' AND vr.requested_at <= ?';
        params.push(filters.endDate);
    }
    if (filters.search && filters.search.trim()) {
        const s = `%${filters.search.trim()}%`;
        query += ' AND (v.name LIKE ? OR v.mobile LIKE ? OR f.flat_number LIKE ? OR u_res.name LIKE ? OR v.vehicle_number LIKE ?)';
        params.push(s, s, s, s, s);
    }
    const [rows] = await pool.query(query, params);
    return Number(rows[0]?.total || 0);
}
async function updateVisitorRequestDecision(id, status, responseBy, rejectionReason) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    const now = new Date();
    const [result] = await pool.query(`UPDATE visitor_requests 
     SET status = ?, responded_at = ?, response_by = ?, rejection_reason = ? 
     WHERE id = ? AND status = 'PENDING'`, [status, now, responseBy, rejectionReason || null, id]);
    return result.affectedRows > 0;
}
async function recordVisitorEntry(id, entryBy) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    const now = new Date();
    const [result] = await pool.query(`UPDATE visitor_requests 
     SET status = 'INSIDE', 
         entry_time = COALESCE(entry_time, ?),
         responded_at = COALESCE(responded_at, ?),
         response_by = COALESCE(response_by, ?)
     WHERE id = ?`, [now, now, entryBy || 'Security Guard', id]);
    return result.affectedRows > 0;
}
async function recordVisitorExit(id) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    const now = new Date();
    const [result] = await pool.query(`UPDATE visitor_requests 
     SET status = 'EXITED', 
         exit_time = ?
     WHERE id = ?`, [now, id]);
    return result.affectedRows > 0;
}
// -------------------------------------------------------------
// NOTIFICATIONS & AUDIT LOGS
// -------------------------------------------------------------
async function createNotification(data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return;
    await pool.query(`INSERT INTO notifications (id, recipient_id, type, title, message, related_entity_id) 
     VALUES (?, ?, ?, ?, ?, ?)`, [data.id, data.recipientId, data.type, data.title, data.message, data.relatedEntityId || null]);
}
async function findNotificationsByRecipient(recipientId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return [];
    const [rows] = await pool.query('SELECT * FROM notifications WHERE recipient_id = ? ORDER BY created_at DESC LIMIT 50', [recipientId]);
    return rows.map((r) => ({
        id: r.id,
        recipientId: r.recipient_id,
        type: r.type,
        title: r.title,
        message: r.message,
        relatedEntityId: r.related_entity_id,
        read: Boolean(r.is_read),
        createdAt: r.created_at,
    }));
}
async function createAuditLog(data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return;
    await pool.query(`INSERT INTO audit_logs (id, actor_id, actor_role, society_id, request_id, action, entity_type, entity_id, metadata, ip_address) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
        data.id,
        data.actorId,
        data.actorRole,
        data.societyId,
        data.requestId || null,
        data.action,
        data.entityType,
        data.entityId,
        data.metadata || null,
        data.ipAddress || null,
    ]);
}
// -------------------------------------------------------------
// OTP RECORDS
// -------------------------------------------------------------
async function saveOtpRecord(id, mobile, otp, expiresMinutes = 10) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return;
    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
    const expiresAt = new Date(Date.now() + expiresMinutes * 60 * 1000);
    console.log(`[DB-OTP] Saving OTP record: id=${id}, mobile=${cleanMobile}, otp=${otp}, expires=${expiresAt.toISOString()}`);
    await pool.query('INSERT INTO otp_records (id, mobile, otp, expires_at, used) VALUES (?, ?, ?, ?, 0)', [id, cleanMobile, otp, expiresAt]);
}
async function verifyOtpRecord(mobile, otp) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
    const trimmedOtp = otp.trim();
    // Dedicated App Store / Play Store Review demo account static OTP bypass
    if (mysql_1.APP_REVIEW_DEMO_MOBILE &&
        mysql_1.APP_REVIEW_DEMO_OTP &&
        cleanMobile === mysql_1.APP_REVIEW_DEMO_MOBILE &&
        trimmedOtp === mysql_1.APP_REVIEW_DEMO_OTP) {
        console.log(`[DB-OTP] Dedicated App Review static OTP accepted for +91-${cleanMobile}`);
        return true;
    }
    // Master demo OTP 123456 accepted if ALLOW_DEV_FIXED_OTP is enabled
    if (process.env.ALLOW_DEV_FIXED_OTP === 'true' && trimmedOtp === '123456') {
        console.log(`[DB-OTP] Master test OTP 123456 bypass accepted for +91-${cleanMobile}`);
        return true;
    }
    const now = new Date();
    const [rows] = await pool.query('SELECT * FROM otp_records WHERE (mobile = ? OR mobile = ?) AND otp = ? AND used = 0 AND expires_at > ? ORDER BY created_at DESC LIMIT 1', [cleanMobile, mobile, trimmedOtp, now]);
    if (!rows || rows.length === 0) {
        // Check if there was an expired or used record to log accurate diagnosis
        const [auditRows] = await pool.query('SELECT id, otp, used, expires_at FROM otp_records WHERE mobile = ? OR mobile = ? ORDER BY created_at DESC LIMIT 3', [cleanMobile, mobile]);
        console.warn(`[DB-OTP] Verification failed for +91-${cleanMobile} with OTP "${trimmedOtp}". Recent records:`, auditRows);
        return false;
    }
    // Mark used
    await pool.query('UPDATE otp_records SET used = 1 WHERE id = ?', [rows[0].id]);
    console.log(`[DB-OTP] OTP record ${rows[0].id} verified and marked as used for +91-${cleanMobile}`);
    return true;
}
// -------------------------------------------------------------
// FLATS HIERARCHY FOR REGISTRATION
// -------------------------------------------------------------
async function getFlatsHierarchy(societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return { wings: [], floors: {}, flats: [] };
    // Only return flats that are UNREGISTERED / UNOCCUPIED and have NO pending registration
    const [rows] = await pool.query(`SELECT f.id, f.flat_number, f.wing, f.floor, f.resident_id 
     FROM flats f 
     WHERE f.society_id = ? 
       AND (f.resident_id IS NULL OR f.resident_id = '')
       AND f.id NOT IN (
         SELECT flat_id FROM resident_registrations 
         WHERE society_id = ? AND status = 'PENDING'
       )
     ORDER BY f.wing, f.floor, f.flat_number`, [societyId, societyId]);
    const wingsSet = new Set();
    const floorsMap = {};
    const flatsList = [];
    for (const r of rows) {
        const w = r.wing;
        wingsSet.add(w);
        if (!floorsMap[w])
            floorsMap[w] = [];
        if (!floorsMap[w].includes(r.floor))
            floorsMap[w].push(r.floor);
        flatsList.push({
            id: r.id,
            flatNumber: r.flat_number,
            wing: r.wing,
            floor: r.floor,
            isOccupied: Boolean(r.resident_id),
        });
    }
    for (const w of Object.keys(floorsMap)) {
        floorsMap[w].sort((a, b) => a - b);
    }
    return {
        wings: Array.from(wingsSet).sort(),
        floors: floorsMap,
        flats: flatsList,
    };
}
// -------------------------------------------------------------
// RESIDENT REGISTRATION QUERIES
// -------------------------------------------------------------
async function createResidentRegistration(data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const now = new Date();
    await pool.query(`INSERT INTO resident_registrations 
     (id, society_id, mobile, name, wing, floor, flat_id, flat_number, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`, [
        data.id,
        data.societyId,
        data.mobile,
        data.name || 'Resident',
        data.wing,
        data.floor,
        data.flatId,
        data.flatNumber,
        now,
    ]);
    return findResidentRegistrationById(data.id);
}
async function findResidentRegistrationById(id) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const [rows] = await pool.query('SELECT * FROM resident_registrations WHERE id = ? LIMIT 1', [id]);
    if (!rows[0])
        return null;
    const r = rows[0];
    return {
        id: r.id,
        societyId: r.society_id,
        mobile: r.mobile,
        name: r.name,
        wing: r.wing,
        floor: r.floor,
        flatId: r.flat_id,
        flatNumber: r.flat_number,
        status: r.status,
        rejectionReason: r.rejection_reason,
        reviewedBy: r.reviewed_by,
        reviewedAt: r.reviewed_at ? new Date(r.reviewed_at).toISOString() : undefined,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : undefined,
    };
}
async function findLatestRegistrationByMobile(mobile) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
    const [rows] = await pool.query('SELECT * FROM resident_registrations WHERE mobile = ? OR mobile LIKE ? ORDER BY created_at DESC LIMIT 1', [mobile, `%${cleanMobile}`]);
    if (!rows[0])
        return null;
    const r = rows[0];
    return {
        id: r.id,
        societyId: r.society_id,
        mobile: r.mobile,
        name: r.name,
        wing: r.wing,
        floor: r.floor,
        flatId: r.flat_id,
        flatNumber: r.flat_number,
        status: r.status,
        rejectionReason: r.rejection_reason,
        reviewedBy: r.reviewed_by,
        reviewedAt: r.reviewed_at ? new Date(r.reviewed_at).toISOString() : undefined,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : undefined,
    };
}
async function findResidentRegistrations(filters) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return [];
    let query = 'SELECT * FROM resident_registrations WHERE society_id = ?';
    const params = [filters.societyId];
    if (filters.status && filters.status !== 'ALL') {
        query += ' AND status = ?';
        params.push(filters.status);
    }
    query += ' ORDER BY created_at DESC';
    if (filters.limit) {
        query += ' LIMIT ?';
        params.push(filters.limit);
    }
    const [rows] = await pool.query(query, params);
    return rows.map((r) => ({
        id: r.id,
        societyId: r.society_id,
        mobile: r.mobile,
        name: r.name,
        wing: r.wing,
        floor: r.floor,
        flatId: r.flat_id,
        flatNumber: r.flat_number,
        status: r.status,
        rejectionReason: r.rejection_reason,
        reviewedBy: r.reviewed_by,
        reviewedAt: r.reviewed_at ? new Date(r.reviewed_at).toISOString() : undefined,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : undefined,
    }));
}
async function approveResidentRegistration(id, adminId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return { success: false, error: 'Database unavailable' };
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        // 1. Fetch registration request and lock
        const [regRows] = await connection.query('SELECT * FROM resident_registrations WHERE id = ? FOR UPDATE', [id]);
        if (!regRows[0]) {
            await connection.rollback();
            return { success: false, error: 'Registration request not found' };
        }
        const reg = regRows[0];
        if (reg.status !== 'PENDING') {
            await connection.rollback();
            return { success: false, error: `Request already ${reg.status.toLowerCase()}` };
        }
        // 2. Verify flat exists
        const [flatRows] = await connection.query('SELECT * FROM flats WHERE id = ? FOR UPDATE', [reg.flat_id]);
        if (!flatRows[0]) {
            await connection.rollback();
            return { success: false, error: 'Associated flat not found in society' };
        }
        // 3. Check or create user
        const cleanMobile = reg.mobile.replace(/\D/g, '').slice(-10);
        const [existingUsers] = await connection.query('SELECT * FROM users WHERE mobile = ? OR mobile LIKE ? LIMIT 1', [reg.mobile, `%${cleanMobile}`]);
        let userId;
        const now = new Date();
        if (existingUsers[0]) {
            userId = existingUsers[0].id;
            await connection.query('UPDATE users SET status = "ACTIVE", society_id = ?, updated_at = ? WHERE id = ?', [reg.society_id, now, userId]);
        }
        else {
            userId = `res_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
            await connection.query(`INSERT INTO users (id, name, mobile, role, society_id, status, created_at)
         VALUES (?, ?, ?, 'RESIDENT', ?, 'ACTIVE', ?)`, [userId, reg.name || 'Resident', reg.mobile, reg.society_id, now]);
        }
        // 4. Assign flat resident_id
        await connection.query('UPDATE flats SET resident_id = ? WHERE id = ?', [userId, reg.flat_id]);
        // 5. Update registration request status
        await connection.query(`UPDATE resident_registrations 
       SET status = 'APPROVED', reviewed_by = ?, reviewed_at = ?, updated_at = ?
       WHERE id = ?`, [adminId, now, now, id]);
        // 6. Create Audit Log
        const auditId = `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        await connection.query(`INSERT INTO audit_logs (id, actor_id, actor_role, society_id, request_id, action, entity_type, entity_id, metadata)
       VALUES (?, ?, 'ADMIN', ?, ?, 'RESIDENT_REGISTRATION_APPROVED', 'RESIDENT_REGISTRATION', ?, ?)`, [
            auditId,
            adminId,
            reg.society_id,
            id,
            id,
            JSON.stringify({ mobile: reg.mobile, flatNumber: reg.flat_number, userId }),
        ]);
        await connection.commit();
        // Fetch newly created/updated user
        const [finalUserRows] = await pool.query('SELECT * FROM users WHERE id = ?', [userId]);
        const finalUser = finalUserRows[0];
        return {
            success: true,
            user: {
                id: finalUser.id,
                name: finalUser.name,
                mobile: finalUser.mobile,
                email: finalUser.email,
                role: finalUser.role,
                societyId: finalUser.society_id,
                status: finalUser.status,
                createdAt: finalUser.created_at,
                updatedAt: finalUser.updated_at,
            },
        };
    }
    catch (err) {
        await connection.rollback();
        console.error('[DB] Approval transaction failed:', err);
        return { success: false, error: err.message || 'Transaction failed' };
    }
    finally {
        connection.release();
    }
}
async function rejectResidentRegistration(id, adminId, reason) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return { success: false, error: 'Database unavailable' };
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const [regRows] = await connection.query('SELECT * FROM resident_registrations WHERE id = ? FOR UPDATE', [id]);
        if (!regRows[0]) {
            await connection.rollback();
            return { success: false, error: 'Registration request not found' };
        }
        const reg = regRows[0];
        if (reg.status !== 'PENDING') {
            await connection.rollback();
            return { success: false, error: `Request already ${reg.status.toLowerCase()}` };
        }
        const now = new Date();
        await connection.query(`UPDATE resident_registrations 
       SET status = 'REJECTED', rejection_reason = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ?
       WHERE id = ?`, [reason || 'Application rejected by society administrator', adminId, now, now, id]);
        // Audit Log
        const auditId = `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        await connection.query(`INSERT INTO audit_logs (id, actor_id, actor_role, society_id, request_id, action, entity_type, entity_id, metadata)
       VALUES (?, ?, 'ADMIN', ?, ?, 'RESIDENT_REGISTRATION_REJECTED', 'RESIDENT_REGISTRATION', ?, ?)`, [
            auditId,
            adminId,
            reg.society_id,
            id,
            id,
            JSON.stringify({ mobile: reg.mobile, flatNumber: reg.flat_number, reason }),
        ]);
        await connection.commit();
        return { success: true };
    }
    catch (err) {
        await connection.rollback();
        console.error('[DB] Rejection transaction failed:', err);
        return { success: false, error: err.message || 'Transaction failed' };
    }
    finally {
        connection.release();
    }
}
// -------------------------------------------------------------
// ADMIN DASHBOARD CORE DATABASE HELPERS
// -------------------------------------------------------------
async function findGatesBySociety(societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return [];
    const [rows] = await pool.query(`SELECT g.*, 
       (SELECT COUNT(*) FROM visitor_requests vr 
        WHERE vr.gate_id = g.id 
          AND DATE(vr.requested_at) = CURRENT_DATE()) as visitors_today
     FROM gates g 
     WHERE g.society_id = ?
     ORDER BY g.name`, [societyId]);
    return rows.map((r) => ({
        id: r.id,
        name: r.name,
        location: r.location,
        status: (r.status || 'OPERATIONAL').toLowerCase(),
        visitorsToday: Number(r.visitors_today || 0),
    }));
}
async function toggleGateStatus(gateId, status) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    await pool.query('UPDATE gates SET status = ? WHERE id = ?', [status.toUpperCase(), gateId]);
    return true;
}
async function findGuardsWithDetails(societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return [];
    const [rows] = await pool.query(`SELECT g.id as guard_id, g.user_id, g.shift, g.status as guard_status,
            u.name, u.mobile, u.created_at as joined_date,
            gt.name as gate_name
     FROM guards g
     INNER JOIN users u ON g.user_id = u.id
     LEFT JOIN gates gt ON g.gate_id = gt.id
     WHERE u.society_id = ?
     ORDER BY u.name`, [societyId]);
    return rows.map((r) => {
        let normalizedShift = 'morning';
        const sLower = (r.shift || '').toLowerCase();
        if (sLower.includes('evening') || sLower.includes('afternoon'))
            normalizedShift = 'evening';
        else if (sLower.includes('night'))
            normalizedShift = 'night';
        let normalizedStatus = 'on_duty';
        const stLower = (r.guard_status || '').toLowerCase();
        if (stLower.includes('off'))
            normalizedStatus = 'off_duty';
        else if (stLower.includes('leave'))
            normalizedStatus = 'on_leave';
        return {
            id: r.guard_id,
            userId: r.user_id,
            name: r.name,
            phone: r.mobile ? `+91 ${r.mobile}` : '+91 99000 00000',
            assignedGate: r.gate_name || 'Main Gate',
            shift: normalizedShift,
            rawShift: r.shift,
            status: normalizedStatus,
            joinedDate: r.joined_date ? new Date(r.joined_date).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
        };
    });
}
async function createGuardRecord(data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        throw new Error('Database pool unavailable');
    const cleanMobile = String(data.mobile).replace(/\D/g, '').slice(-10);
    if (cleanMobile.length < 10) {
        throw new Error('Device login mobile must be a valid 10-digit number');
    }
    const pin = data.pin && String(data.pin).trim() ? String(data.pin).trim() : '1234';
    const pinHash = bcryptjs_1.default.hashSync(pin, 10);
    // 1. Locate or create User
    let actualUserId;
    const existingUser = await findUserByMobile(cleanMobile);
    if (existingUser) {
        actualUserId = existingUser.id;
        await pool.query(`UPDATE users SET name = ?, role = 'GUARD', society_id = ?, status = 'ACTIVE', pin_hash = ? WHERE id = ?`, [data.name.trim(), data.societyId, pinHash, actualUserId]);
    }
    else {
        actualUserId = 'usr_' + (0, uuid_1.v4)().replace(/-/g, '').slice(0, 12);
        await pool.query(`INSERT INTO users (id, name, mobile, role, society_id, status, pin_hash)
       VALUES (?, ?, ?, 'GUARD', ?, 'ACTIVE', ?)`, [actualUserId, data.name.trim(), cleanMobile, data.societyId, pinHash]);
    }
    // 2. Ensure an active Gate exists for this society
    let targetGateId = data.gateId;
    if (!targetGateId) {
        const [gRows] = await pool.query('SELECT id, name FROM gates WHERE society_id = ? LIMIT 1', [data.societyId]);
        if (gRows[0]) {
            targetGateId = gRows[0].id;
        }
        else {
            targetGateId = 'gate_' + (0, uuid_1.v4)().replace(/-/g, '').slice(0, 10);
            await pool.query('INSERT INTO gates (id, society_id, name, location, status) VALUES (?, ?, ?, ?, ?)', [targetGateId, data.societyId, data.gateName?.trim() || 'Main Gate', 'Primary Society Entrance', 'OPERATIONAL']);
        }
    }
    // 3. Upsert into guards table
    const [existingGuard] = await pool.query('SELECT id FROM guards WHERE user_id = ? LIMIT 1', [actualUserId]);
    let guardId;
    if (existingGuard[0]) {
        guardId = existingGuard[0].id;
        await pool.query(`UPDATE guards SET gate_id = ?, shift = '24/7 Gate Kiosk', status = 'ON_DUTY' WHERE id = ?`, [targetGateId, guardId]);
    }
    else {
        guardId = 'grd_' + (0, uuid_1.v4)().replace(/-/g, '').slice(0, 12);
        await pool.query(`INSERT INTO guards (id, user_id, gate_id, shift, status)
       VALUES (?, ?, ?, '24/7 Gate Kiosk', 'ON_DUTY')`, [guardId, actualUserId, targetGateId]);
    }
    return {
        id: guardId,
        userId: actualUserId,
        name: data.name.trim(),
        phone: '+91 ' + cleanMobile,
        devicePin: pin,
        assignedGate: 'Gate Device',
        shift: 'All Shifts',
        status: 'on_duty',
        joinedDate: new Date().toISOString().slice(0, 10),
    };
}
async function updateGuardRecord(guardId, societyId, data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        throw new Error('Database pool unavailable');
    // Verify guard exists and belongs to this society
    const [rows] = await pool.query(`SELECT g.id, g.user_id, u.mobile, u.name, g.status
     FROM guards g
     INNER JOIN users u ON g.user_id = u.id
     WHERE g.id = ? AND u.society_id = ?
     LIMIT 1`, [guardId, societyId]);
    if (!rows || rows.length === 0) {
        throw new Error('Guard device not found in your society');
    }
    const guard = rows[0];
    const userId = guard.user_id;
    const rawPhone = data.phone || data.mobile;
    let cleanMobile = null;
    if (rawPhone !== undefined && rawPhone !== null && String(rawPhone).trim() !== '') {
        cleanMobile = String(rawPhone).replace(/\D/g, '').slice(-10);
        if (cleanMobile.length < 10) {
            throw new Error('Device login mobile must be a valid 10-digit number');
        }
        // Check if another user already has this mobile
        const [existing] = await pool.query('SELECT id FROM users WHERE mobile = ? AND id != ? LIMIT 1', [cleanMobile, userId]);
        if (existing.length > 0) {
            throw new Error(`Mobile number '${cleanMobile}' is already assigned to another account.`);
        }
    }
    // Pin update (4 digits)
    let pinHash = null;
    if (data.pin && String(data.pin).trim()) {
        const cleanPin = String(data.pin).trim();
        if (cleanPin.length < 4) {
            throw new Error('Security PIN must be at least 4 digits');
        }
        pinHash = bcryptjs_1.default.hashSync(cleanPin, 10);
    }
    // Update user fields
    const userUpdates = [];
    const userParams = [];
    if (data.name && data.name.trim()) {
        userUpdates.push('name = ?');
        userParams.push(data.name.trim());
    }
    if (cleanMobile) {
        userUpdates.push('mobile = ?');
        userParams.push(cleanMobile);
    }
    if (pinHash) {
        userUpdates.push('pin_hash = ?');
        userParams.push(pinHash);
    }
    if (userUpdates.length > 0) {
        userUpdates.push('updated_at = NOW()');
        userParams.push(userId);
        await pool.query(`UPDATE users SET ${userUpdates.join(', ')} WHERE id = ?`, userParams);
    }
    // Update guard status
    if (data.status) {
        const sUpper = String(data.status).toUpperCase();
        const dbStatus = sUpper.includes('OFF') ? 'OFF_DUTY' : sUpper.includes('LEAVE') ? 'ON_LEAVE' : 'ON_DUTY';
        await pool.query('UPDATE guards SET status = ? WHERE id = ?', [dbStatus, guardId]);
    }
    const guards = await findGuardsWithDetails(societyId);
    return guards.find((g) => g.id === guardId) || null;
}
async function deleteGuardRecord(guardId, societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    const [rows] = await pool.query(`SELECT g.id FROM guards g JOIN users u ON g.user_id = u.id WHERE g.id = ? AND u.society_id = ? LIMIT 1`, [guardId, societyId]);
    if (!rows || rows.length === 0)
        return false;
    await pool.query('DELETE FROM guards WHERE id = ?', [guardId]);
    return true;
}
async function findFlatsWithResidents(societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return [];
    const [rows] = await pool.query(`SELECT f.*, u.id as user_id, u.name as res_name, u.mobile as res_mobile, u.email as res_email
     FROM flats f 
     LEFT JOIN users u ON f.resident_id = u.id 
     WHERE f.society_id = ? 
     ORDER BY f.wing, f.floor, f.flat_number`, [societyId]);
    // Fetch family members & vehicles for society
    let familyMap = {};
    let vehicleMap = {};
    let vehicleNumbersMap = {};
    let vehiclesListMap = {};
    try {
        const [famRows] = await pool.query(`SELECT resident_id, flat_id, id, name, relationship, phone FROM family_members WHERE society_id = ?`, [societyId]);
        for (const fam of (famRows || [])) {
            const key = fam.flat_id || fam.resident_id;
            if (!familyMap[key])
                familyMap[key] = [];
            familyMap[key].push({
                id: fam.id,
                name: fam.name,
                phone: fam.phone ? `+91 ${fam.phone}` : '',
                role: fam.relationship,
                isOwner: false,
            });
        }
        const [vehRows] = await pool.query(`SELECT id, resident_id, flat_id, vehicle_number, type, brand, model FROM vehicles WHERE society_id = ?`, [societyId]);
        for (const v of (vehRows || [])) {
            const key = v.flat_id || v.resident_id;
            vehicleMap[key] = (vehicleMap[key] || 0) + 1;
            if (!vehicleNumbersMap[key])
                vehicleNumbersMap[key] = [];
            if (v.vehicle_number && !vehicleNumbersMap[key].includes(v.vehicle_number)) {
                vehicleNumbersMap[key].push(v.vehicle_number);
            }
            if (!vehiclesListMap[key])
                vehiclesListMap[key] = [];
            vehiclesListMap[key].push({
                id: v.id,
                vehicleNumber: v.vehicle_number,
                type: v.type,
                brand: v.brand,
                model: v.model,
            });
        }
    }
    catch (err) {
        // Tables might be empty
    }
    // Fetch real maintenance dues from maintenance_invoices
    let maintMap = {};
    try {
        const [invRows] = await pool.query(`SELECT flat_id, total_amount, paid_amount, status 
       FROM maintenance_invoices 
       WHERE society_id = ? 
       ORDER BY created_at DESC`, [societyId]);
        for (const inv of (invRows || [])) {
            if (!maintMap[inv.flat_id]) {
                const remaining = Math.max(0, Number(inv.total_amount) - Number(inv.paid_amount));
                let s = 'paid';
                if (inv.status === 'PAID') {
                    s = 'paid';
                }
                else if (inv.status === 'OVERDUE') {
                    s = 'overdue';
                }
                else {
                    s = remaining > 0 ? 'due' : 'paid';
                }
                maintMap[inv.flat_id] = {
                    status: s,
                    dueAmount: s !== 'paid' ? remaining : 0,
                };
            }
        }
    }
    catch (err) {
        // Table might be empty
    }
    return rows.map((r) => {
        const isOccupied = !!r.resident_id && !!r.res_name;
        const owner = isOccupied ? [
            {
                id: r.user_id || `res_${r.id}`,
                name: r.res_name,
                phone: r.res_mobile ? `+91 ${r.res_mobile}` : '',
                email: r.res_email || '',
                role: 'owner',
                isOwner: true,
            }
        ] : [];
        const famList = isOccupied ? (familyMap[r.id] || familyMap[r.user_id] || []) : [];
        const residents = [...owner, ...famList];
        const vehNumbers = (vehicleNumbersMap[r.id] || (r.user_id ? vehicleNumbersMap[r.user_id] : [])) || [];
        const vehList = (vehiclesListMap[r.id] || (r.user_id ? vehiclesListMap[r.user_id] : [])) || [];
        const vehicleCount = vehNumbers.length > 0 ? vehNumbers.length : ((vehicleMap[r.id] || (r.user_id ? vehicleMap[r.user_id] : 0)) || 0);
        const type = r.flat_number.endsWith('01') || r.flat_number.endsWith('04') ? '3BHK' : '2BHK';
        const maint = maintMap[r.id] || (isOccupied ? { status: 'due', dueAmount: 2500 } : { status: 'paid', dueAmount: 0 });
        return {
            id: r.id,
            number: r.flat_number,
            wing: r.wing.replace(/^Wing\s*/i, '').trim(),
            fullWing: r.wing,
            floor: Number(r.floor || 1),
            type,
            status: isOccupied ? 'occupied' : 'vacant',
            residents,
            vehicleCount,
            vehicleNumbers: vehNumbers,
            vehicles: vehList,
            maintenanceStatus: maint.status,
            maintenanceDueAmount: maint.dueAmount,
        };
    });
}
async function createFlatRecord(data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        throw new Error('Database pool unavailable');
    const cleanWing = data.wing.startsWith('Wing') ? data.wing : `Wing ${data.wing.trim()}`;
    const flatNumber = data.flatNumber.trim().toUpperCase();
    const flatId = `flat_${flatNumber.toLowerCase().replace(/[^a-z0-9]/g, '')}_${Date.now()}`;
    const floor = data.floor || parseInt(flatNumber.replace(/^\D+/, '').slice(0, -2)) || 1;
    let residentId = null;
    if (data.ownerName && data.ownerPhone) {
        const cleanDigits = data.ownerPhone.replace(/\D/g, '').slice(-10);
        if (cleanDigits.length === 10) {
            const [existingUser] = await pool.query('SELECT id FROM users WHERE mobile = ? LIMIT 1', [cleanDigits]);
            if (existingUser && existingUser.length > 0) {
                residentId = existingUser[0].id;
                await pool.query(`UPDATE users SET name = COALESCE(NULLIF(?, ''), name), society_id = ?, status = 'ACTIVE' WHERE id = ?`, [data.ownerName.trim(), data.societyId, residentId]);
            }
            else {
                residentId = `res_${cleanDigits}`;
                await pool.query(`INSERT INTO users (id, name, mobile, role, society_id, status)
           VALUES (?, ?, ?, 'RESIDENT', ?, 'ACTIVE')
           ON DUPLICATE KEY UPDATE name = VALUES(name), status = 'ACTIVE'`, [residentId, data.ownerName.trim(), cleanDigits, data.societyId]);
                const [recheck] = await pool.query('SELECT id FROM users WHERE mobile = ? LIMIT 1', [cleanDigits]);
                if (recheck && recheck.length > 0) {
                    residentId = recheck[0].id;
                }
            }
        }
    }
    await pool.query(`INSERT INTO flats (id, society_id, flat_number, wing, floor, resident_id)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE resident_id = VALUES(resident_id), floor = VALUES(floor)`, [flatId, data.societyId, flatNumber, cleanWing, floor, residentId]);
    return {
        id: flatId,
        number: flatNumber,
        wing: cleanWing.replace(/^Wing\s*/i, '').trim(),
        fullWing: cleanWing,
        floor,
        type: '2BHK',
        status: residentId ? 'occupied' : 'vacant',
        residents: residentId ? [
            {
                id: residentId,
                name: data.ownerName,
                phone: data.ownerPhone,
                role: 'owner',
                isOwner: true,
            }
        ] : [],
        vehicleCount: residentId ? 1 : 0,
        maintenanceStatus: 'paid',
        maintenanceDueAmount: 0,
    };
}
async function findAdminVisitorLogs(societyId, filter) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return [];
    let query = `
    SELECT 
      vr.id,
      vr.society_id as societyId,
      vr.status,
      vr.requested_at as requestedAt,
      vr.responded_at as respondedAt,
      vr.entry_time as enteredAt,
      vr.exit_time as exitedAt,
      vr.response_by as responseBy,
      vr.rejection_reason as rejectionReason,
      v.id as visitorId,
      v.name as visitorName,
      v.mobile as visitorMobile,
      v.purpose as purpose,
      v.visitor_type as visitorType,
      v.vehicle_number as vehicleNumber,
      v.photo_url as photoUrl,
      v.thumb_url as thumbUrl,
      v.photo_key as photoKey,
      f.flat_number as flatNumber,
      f.wing as buildingWing,
      u_res.name as residentName,
      COALESCE(u_grd.name, 'Gate Security') as guardName,
      COALESCE(g.name, 'Main Gate') as gateName
    FROM visitor_requests vr
    INNER JOIN visitors v ON vr.visitor_id = v.id
    LEFT JOIN flats f ON vr.flat_id = f.id
    LEFT JOIN users u_res ON vr.resident_id = u_res.id
    LEFT JOIN users u_grd ON vr.guard_id = u_grd.id
    LEFT JOIN gates g ON vr.gate_id = g.id
    WHERE vr.society_id = ?
  `;
    const params = [societyId];
    if (filter?.tab === 'live') {
        query += " AND (UPPER(vr.status) IN ('PENDING', 'INSIDE'))";
    }
    else if (filter?.tab === 'today') {
        query += " AND (DATE(vr.requested_at) = CURRENT_DATE() OR UPPER(vr.status) IN ('PENDING', 'INSIDE'))";
    }
    if (filter?.gate && filter.gate !== 'all') {
        query += " AND (g.id = ? OR LOWER(g.name) = LOWER(?))";
        params.push(filter.gate, filter.gate);
    }
    if (filter?.search && filter.search.trim()) {
        const s = `%${filter.search.trim().toLowerCase()}%`;
        query += " AND (LOWER(v.name) LIKE ? OR LOWER(f.flat_number) LIKE ? OR LOWER(v.mobile) LIKE ?)";
        params.push(s, s, s);
    }
    query += ' ORDER BY vr.requested_at DESC';
    if (filter?.limit) {
        query += ' LIMIT ?';
        params.push(Number(filter.limit));
    }
    else {
        query += ' LIMIT 100';
    }
    const [rows] = await pool.query(query, params);
    return rows.map((r) => {
        let normStatus = (r.status || 'pending').toLowerCase();
        if (normStatus === 'rejected')
            normStatus = 'denied';
        let normPurpose = (r.visitorType || r.purpose || 'guest').toLowerCase();
        if (!['guest', 'delivery', 'maintenance', 'cab', 'other'].includes(normPurpose)) {
            normPurpose = 'guest';
        }
        const resolvedPhoto = r.photoKey
            ? `/api/visitor-requests/${r.id}/photo`
            : (r.photoUrl || undefined);
        const resolvedThumb = r.thumbUrl || resolvedPhoto;
        return {
            id: r.id,
            name: r.visitorName,
            phone: r.visitorMobile || '',
            photo: resolvedPhoto,
            photoUrl: r.photoUrl || resolvedPhoto,
            thumbUrl: resolvedThumb,
            purpose: normPurpose,
            status: normStatus,
            flatNumber: r.flatNumber || 'A-402',
            residentName: r.residentName || 'Sahil Arote',
            gate: r.gateName || 'Main Gate',
            guardName: r.guardName || 'Ramesh Singh',
            vehicleNumber: r.vehicleNumber || undefined,
            requestedAt: r.requestedAt,
            approvedAt: (normStatus === 'approved' || normStatus === 'inside' || normStatus === 'exited') ? (r.respondedAt || r.requestedAt) : undefined,
            enteredAt: r.enteredAt || ((normStatus === 'inside' || normStatus === 'exited') ? (r.respondedAt || r.requestedAt) : undefined),
            exitedAt: r.exitedAt || (normStatus === 'exited' ? r.respondedAt : undefined),
            deniedAt: normStatus === 'denied' ? r.respondedAt : undefined,
        };
    });
}
async function updateVisitorStatusByAdmin(requestId, action, reason) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    const now = new Date();
    if (action === 'approve') {
        await pool.query(`UPDATE visitor_requests 
       SET status = 'INSIDE', entry_time = ?, responded_at = ?, response_by = 'Society Admin'
       WHERE id = ?`, [now, now, requestId]);
    }
    else if (action === 'deny') {
        await pool.query(`UPDATE visitor_requests 
       SET status = 'REJECTED', responded_at = ?, response_by = 'Society Admin', rejection_reason = ?
       WHERE id = ?`, [now, reason || 'Denied by Administrator', requestId]);
    }
    else if (action === 'exit') {
        await pool.query(`UPDATE visitor_requests 
       SET status = 'EXITED', exit_time = ?
       WHERE id = ?`, [now, requestId]);
    }
    return true;
}
async function findFamilyMembersByResident(residentId, societyId) {
    try {
        const pool = await (0, mysql_1.getMysqlPool)();
        if (!pool)
            return [];
        const flat = await findFlatByResidentId(residentId);
        const flatId = flat?.id || null;
        const [rows] = await pool.query(`SELECT id, society_id as societyId, resident_id as residentId, flat_id as flatId,
              name, relationship, phone, status, created_at as createdAt
       FROM family_members
       WHERE society_id = ?
         AND status = 'ACTIVE'
         AND (resident_id = ? OR (? IS NOT NULL AND flat_id = ?))
       ORDER BY created_at DESC`, [societyId, residentId, flatId, flatId]);
        return rows || [];
    }
    catch (err) {
        console.error('[DB] Error finding family members:', err.message);
        return [];
    }
}
async function createFamilyMember(data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        throw new Error('Database not available');
    const id = `fam_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    await pool.query(`INSERT INTO family_members (id, society_id, resident_id, flat_id, name, relationship, phone, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`, [id, data.societyId, data.residentId, data.flatId || null, data.name, data.relationship, data.phone || null]);
    return {
        id,
        societyId: data.societyId,
        residentId: data.residentId,
        flatId: data.flatId,
        name: data.name,
        relationship: data.relationship,
        phone: data.phone,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
    };
}
async function deleteFamilyMember(id, residentId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    // Allow deletion if residentId is the primary owner OR if caller belongs to the same flat
    const flat = await findFlatByResidentId(residentId);
    const flatId = flat?.id || null;
    const [res] = await pool.query(`DELETE FROM family_members 
     WHERE id = ? 
       AND (resident_id = ? OR (? IS NOT NULL AND flat_id = ?))`, [id, residentId, flatId, flatId]);
    return res.affectedRows > 0;
}
async function findVehiclesByResident(residentId, societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return [];
    const [rows] = await pool.query(`SELECT id, society_id as societyId, resident_id as residentId, flat_id as flatId,
            vehicle_number as vehicleNumber, type, brand, model, color, status, created_at as createdAt
     FROM vehicles
     WHERE resident_id = ? AND society_id = ?
     ORDER BY created_at DESC`, [residentId, societyId]);
    return rows || [];
}
async function createVehicle(data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        throw new Error('Database not available');
    const id = `veh_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    await pool.query(`INSERT INTO vehicles (id, society_id, resident_id, flat_id, vehicle_number, type, brand, model, color, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`, [id, data.societyId, data.residentId, data.flatId || null, data.vehicleNumber.toUpperCase(), data.type || 'car', data.brand || '', data.model || '', data.color || '#000000']);
    return {
        id,
        societyId: data.societyId,
        residentId: data.residentId,
        flatId: data.flatId,
        vehicleNumber: data.vehicleNumber.toUpperCase(),
        type: data.type || 'car',
        brand: data.brand || '',
        model: data.model || '',
        color: data.color || '#000000',
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
    };
}
async function deleteVehicle(id, residentId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    const [res] = await pool.query(`DELETE FROM vehicles WHERE id = ? AND resident_id = ?`, [id, residentId]);
    return res.affectedRows > 0;
}
async function deleteVisitorLogByAdmin(societyId, requestId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    // 1. Fetch visitor_id associated with request
    const [rows] = await pool.query('SELECT visitor_id FROM visitor_requests WHERE id = ? AND society_id = ?', [requestId, societyId]);
    if (!rows || rows.length === 0)
        return false;
    const visitorId = rows[0].visitor_id;
    // 2. Delete visitor_request
    await pool.query('DELETE FROM visitor_requests WHERE id = ? AND society_id = ?', [requestId, societyId]);
    // 3. Clean up orphan visitor record if no other requests exist
    if (visitorId) {
        try {
            const [otherReqs] = await pool.query('SELECT COUNT(*) as cnt FROM visitor_requests WHERE visitor_id = ?', [visitorId]);
            if (otherReqs[0]?.cnt === 0) {
                await pool.query('DELETE FROM visitors WHERE id = ?', [visitorId]);
            }
        }
        catch (_) { }
    }
    return true;
}
async function deleteFlatByAdmin(societyId, flatId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    const [flats] = await pool.query('SELECT id, resident_id FROM flats WHERE id = ? AND society_id = ?', [flatId, societyId]);
    if (!flats || flats.length === 0)
        return false;
    const residentId = flats[0].resident_id;
    // Delete related visitor requests, vehicles, family members
    try {
        await pool.query('DELETE FROM visitor_requests WHERE flat_id = ? AND society_id = ?', [flatId, societyId]);
        await pool.query('DELETE FROM family_members WHERE flat_id = ?', [flatId]);
        await pool.query('DELETE FROM vehicles WHERE flat_id = ?', [flatId]);
    }
    catch (_) { }
    // Delete the flat
    const [res] = await pool.query('DELETE FROM flats WHERE id = ? AND society_id = ?', [flatId, societyId]);
    // If there was an assigned resident who has no other flats, optionally clean up or unassign
    if (residentId) {
        try {
            const [otherFlats] = await pool.query('SELECT COUNT(*) as cnt FROM flats WHERE resident_id = ?', [residentId]);
            if (otherFlats[0]?.cnt === 0) {
                await pool.query("UPDATE users SET flat_number = NULL WHERE id = ? AND role = 'RESIDENT'", [residentId]);
            }
        }
        catch (_) { }
    }
    return res.affectedRows > 0;
}
/**
 * Permanently deletes a resident user's PII, household linkages, sessions,
 * push tokens, and community posts inside a transaction while anonymizing
 * financial/audit records (maintenance_invoices & maintenance_payments)
 * so society accounting history remains intact.
 */
async function deleteResidentAccount(residentId, expectedSocietyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        return { deleted: false, code: 'DB_UNAVAILABLE', message: 'Database unavailable' };
    }
    const conn = await pool.getConnection();
    let photoUrlsToDelete = [];
    let deletedSocietyId = expectedSocietyId || '';
    try {
        await conn.beginTransaction();
        const [users] = await conn.query('SELECT id, mobile, role, society_id, deleted_at FROM users WHERE id = ? LIMIT 1 FOR UPDATE', [residentId]);
        if (!users || users.length === 0 || users[0].deleted_at) {
            await conn.rollback();
            return {
                deleted: false,
                code: 'USER_NOT_FOUND',
                message: 'Resident account could not be found or was already deleted',
            };
        }
        const userRow = users[0];
        deletedSocietyId = userRow.society_id || deletedSocietyId;
        if (expectedSocietyId && userRow.society_id && userRow.society_id !== expectedSocietyId) {
            await conn.rollback();
            return {
                deleted: false,
                code: 'FORBIDDEN',
                message: 'Cannot delete an account outside your society scope',
            };
        }
        if (String(userRow.role || '').toUpperCase() !== 'RESIDENT') {
            await conn.rollback();
            return {
                deleted: false,
                code: 'ROLE_RESTRICTED',
                message: 'Administrator and guard accounts must be removed via society administration.',
            };
        }
        const cleanMobile = String(userRow.mobile || '').replace(/\D/g, '').slice(-10);
        // Collect Lost & Found uploaded images for best-effort storage cleanup after commit
        try {
            const [lfImages] = await conn.query('SELECT image_url FROM lost_found_items WHERE author_id = ? AND image_url IS NOT NULL', [residentId]);
            photoUrlsToDelete = (lfImages || [])
                .map((r) => r.image_url)
                .filter((u) => typeof u === 'string' && u.length > 0);
        }
        catch (_) { }
        // 1. Preserve financial audit ledger anonymized (never cascade-delete payment/receipt history)
        await conn.query('UPDATE maintenance_invoices SET resident_id = NULL WHERE resident_id = ?', [residentId]).catch(() => { });
        await conn.query('UPDATE maintenance_payments SET resident_id = NULL WHERE resident_id = ?', [residentId]).catch(() => { });
        // 2. Adjust event RSVP headcounts before removing registrations
        try {
            const [regs] = await conn.query("SELECT event_id, guest_count FROM event_registrations WHERE user_id = ? AND status = 'REGISTERED'", [residentId]);
            for (const r of regs || []) {
                await conn.query('UPDATE society_events SET registration_count = GREATEST(0, registration_count - ?) WHERE id = ?', [Number(r.guest_count) || 1, r.event_id]);
            }
            await conn.query('DELETE FROM event_registrations WHERE user_id = ?', [residentId]);
        }
        catch (_) { }
        // 3. Unlink flat and clean resident-owned personal tables
        await conn.query('UPDATE flats SET resident_id = NULL WHERE resident_id = ?', [residentId]);
        await conn.query('DELETE FROM visitor_requests WHERE resident_id = ?', [residentId]);
        await conn.query('DELETE FROM visitor_invites WHERE resident_id = ?', [residentId]).catch(() => { });
        await conn.query('DELETE FROM notifications WHERE recipient_id = ?', [residentId]);
        await conn.query('DELETE FROM vehicles WHERE resident_id = ?', [residentId]).catch(() => { });
        if (cleanMobile.length === 10) {
            await conn.query(`DELETE FROM family_members
         WHERE resident_id = ?
            OR RIGHT(REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), ' ', ''), '+', ''), '-', ''), 10) = ?`, [residentId, cleanMobile]).catch(() => { });
            await conn.query('DELETE FROM otp_records WHERE mobile = ?', [cleanMobile]).catch(() => { });
            await conn.query('DELETE FROM resident_registrations WHERE mobile = ?', [cleanMobile]).catch(() => { });
        }
        else {
            await conn.query('DELETE FROM family_members WHERE resident_id = ?', [residentId]).catch(() => { });
        }
        // 4. Clean UGC posts, moderation flags, and blocks belonging to the deleted user
        await conn.query('DELETE FROM content_reports WHERE reporter_user_id = ? OR reported_user_id = ?', [residentId, residentId]).catch(() => { });
        await conn.query('DELETE FROM blocked_users WHERE blocker_user_id = ? OR blocked_user_id = ?', [residentId, residentId]).catch(() => { });
        await conn.query('DELETE FROM lost_found_items WHERE author_id = ?', [residentId]).catch(() => { });
        // 5. Purge push tokens & web push subscriptions
        await conn.query('DELETE FROM fcm_tokens WHERE user_id = ?', [residentId]).catch(() => { });
        await conn.query('DELETE FROM push_subscriptions WHERE user_id = ?', [residentId]).catch(() => { });
        // 6. Delete user row so phone number can re-register cleanly in the future
        const [delRes] = await conn.query('DELETE FROM users WHERE id = ?', [residentId]);
        // 7. Record non-PII deletion audit entry
        if (delRes.affectedRows > 0 && deletedSocietyId) {
            await conn.query(`INSERT INTO audit_logs (id, actor_id, actor_role, society_id, action, entity_type, entity_id, metadata)
         VALUES (?, ?, 'SYSTEM', ?, 'ACCOUNT_DELETED', 'USER', ?, ?)`, [
                `audit_${(0, uuid_1.v4)().slice(0, 12)}`,
                residentId,
                deletedSocietyId,
                residentId,
                JSON.stringify({ financialLedgerAnonymized: true }),
            ]).catch(() => { });
        }
        await conn.commit();
        if (delRes.affectedRows > 0) {
            (0, auth_1.revokeUserTokens)(residentId);
            // Best-effort async cleanup of uploaded media
            for (const imgUrl of photoUrlsToDelete) {
                await (0, photoStorageService_1.deleteStoredPhotoByUrl)(imgUrl).catch(() => { });
            }
            return { deleted: true };
        }
        return { deleted: false, code: 'USER_NOT_FOUND', message: 'Account not found' };
    }
    catch (err) {
        await conn.rollback().catch(() => { });
        console.error('[DB] Transaction error during account deletion:', err?.message || err);
        throw err;
    }
    finally {
        conn.release();
    }
}
async function deleteResidentByAdmin(societyId, residentId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    const result = await deleteResidentAccount(residentId, societyId);
    if (result.deleted)
        return true;
    // Fallback for removing a dependent row stored solely in family_members table
    try {
        const [fam] = await pool.query('SELECT id FROM family_members WHERE id = ? AND society_id = ?', [residentId, societyId]);
        if (fam && fam.length > 0) {
            const [res] = await pool.query('DELETE FROM family_members WHERE id = ? AND society_id = ?', [residentId, societyId]);
            return res.affectedRows > 0;
        }
    }
    catch (_) { }
    return false;
}
// =============================================================
// FAMILY MEMBER AUTH & PROVISIONING HELPERS
// =============================================================
async function findActiveFamilyMemberByPhone(cleanPhone) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    const digitsOnly = cleanPhone.replace(/\D/g, '');
    const last10 = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : digitsOnly;
    try {
        const [rows] = await pool.query(`SELECT fm.id, fm.society_id as societyId, fm.resident_id as residentId, fm.flat_id as flatId,
              fm.name, fm.relationship, fm.phone, fm.status, fm.created_at as createdAt,
              f.id as f_id, f.society_id as f_society_id, f.flat_number as f_flat_number, f.wing as f_wing, f.floor as f_floor,
              u.id as u_id, u.name as u_name, u.mobile as u_mobile, u.society_id as u_society_id
       FROM family_members fm
       LEFT JOIN flats f ON (fm.flat_id = f.id OR f.resident_id = fm.resident_id)
       LEFT JOIN users u ON fm.resident_id = u.id
       WHERE (REPLACE(REPLACE(fm.phone, '+', ''), ' ', '') LIKE ? OR fm.phone = ?)
         AND fm.status = 'ACTIVE'
       ORDER BY fm.created_at DESC
       LIMIT 1`, [`%${last10}`, cleanPhone]);
        if (!rows || rows.length === 0)
            return null;
        const r = rows[0];
        return {
            member: {
                id: r.id,
                societyId: r.societyId,
                residentId: r.residentId,
                flatId: r.flatId || r.f_id,
                name: r.name,
                relationship: r.relationship,
                phone: r.phone,
                status: r.status,
                createdAt: r.createdAt,
            },
            flat: r.f_id ? {
                id: r.f_id,
                societyId: r.f_society_id,
                flatNumber: r.f_flat_number,
                wing: r.f_wing,
                floor: r.f_floor,
                residentId: r.residentId,
            } : null,
            primaryOwner: r.u_id ? {
                id: r.u_id,
                name: r.u_name,
                mobile: r.u_mobile,
                role: 'RESIDENT',
                societyId: r.u_society_id,
                status: 'ACTIVE',
                createdAt: '',
                updatedAt: '',
            } : null,
        };
    }
    catch (err) {
        console.error('[DB] Error finding family member by phone:', err.message);
        return null;
    }
}
async function getOrCreateUserForFamilyMember(member, cleanMobile, societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        throw new Error('Database unavailable');
    // Check if user already exists with this mobile
    const [existing] = await pool.query('SELECT * FROM users WHERE mobile = ? LIMIT 1', [cleanMobile]);
    if (existing && existing.length > 0) {
        const u = existing[0];
        return {
            id: u.id,
            name: u.name,
            mobile: u.mobile,
            role: u.role,
            societyId: u.society_id,
            status: u.status,
            createdAt: u.created_at,
            updatedAt: u.updated_at || '',
        };
    }
    // Provision new user row for the family member so auth & FCM work seamlessly
    const newUserId = `usr_fam_${member.id}`;
    await pool.query(`INSERT INTO users (id, name, mobile, role, society_id, status)
     VALUES (?, ?, ?, 'RESIDENT', ?, 'ACTIVE')
     ON DUPLICATE KEY UPDATE name = VALUES(name), status = 'ACTIVE'`, [newUserId, member.name, cleanMobile, societyId]);
    return {
        id: newUserId,
        name: member.name,
        mobile: cleanMobile,
        role: 'RESIDENT',
        societyId,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
}
async function ensureVisitorInvitesTable() {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return;
    try {
        await pool.query(`
      CREATE TABLE IF NOT EXISTS \`visitor_invites\` (
        \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
        \`society_id\` VARCHAR(64) NOT NULL,
        \`flat_id\` VARCHAR(64) NOT NULL,
        \`resident_id\` VARCHAR(64) NOT NULL,
        \`visitor_name\` VARCHAR(128) NOT NULL,
        \`visitor_phone\` VARCHAR(32) DEFAULT NULL,
        \`purpose\` VARCHAR(64) NOT NULL DEFAULT 'guest',
        \`pass_code\` VARCHAR(16) NOT NULL,
        \`valid_from\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`valid_until\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`notes\` TEXT DEFAULT NULL,
        \`status\` VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
        \`used_at\` TIMESTAMP NULL DEFAULT NULL,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (\`society_id\`) REFERENCES \`societies\`(\`id\`) ON DELETE CASCADE,
        FOREIGN KEY (\`resident_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE,
        FOREIGN KEY (\`flat_id\`) REFERENCES \`flats\`(\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    }
    catch (err) {
        // Table may already exist
    }
}
async function generateUniquePassCode(societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        throw new Error('Database unavailable');
    await ensureVisitorInvitesTable();
    for (let attempt = 0; attempt < 10; attempt++) {
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        const [rows] = await pool.query(`SELECT id FROM visitor_invites WHERE society_id = ? AND pass_code = ? AND status = 'ACTIVE' LIMIT 1`, [societyId, code]);
        if (!rows || rows.length === 0) {
            return code;
        }
    }
    return Math.floor(100000 + Math.random() * 900000).toString();
}
async function createVisitorInvite(data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        throw new Error('Database unavailable');
    await ensureVisitorInvitesTable();
    const id = `inv_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`;
    const passCode = await generateUniquePassCode(data.societyId);
    const purpose = data.purpose || 'guest';
    const cleanPhone = data.visitorPhone ? data.visitorPhone.replace(/\D/g, '') : null;
    await pool.query(`INSERT INTO visitor_invites 
     (id, society_id, flat_id, resident_id, visitor_name, visitor_phone, purpose, pass_code, valid_from, valid_until, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`, [
        id,
        data.societyId,
        data.flatId,
        data.residentId,
        data.visitorName.trim(),
        cleanPhone,
        purpose,
        passCode,
        data.validFrom,
        data.validUntil,
        data.notes ? data.notes.trim() : null,
    ]);
    const [created] = await pool.query(`SELECT vi.*, f.flat_number as flatNumber, f.wing, u.name as residentName, u.mobile as residentPhone
     FROM visitor_invites vi
     LEFT JOIN flats f ON vi.flat_id = f.id
     LEFT JOIN users u ON vi.resident_id = u.id
     WHERE vi.id = ?`, [id]);
    const row = created[0];
    return {
        id: row.id,
        societyId: row.society_id,
        flatId: row.flat_id,
        residentId: row.resident_id,
        visitorName: row.visitor_name,
        visitorPhone: row.visitor_phone,
        purpose: row.purpose,
        passCode: row.pass_code,
        validFrom: row.valid_from,
        validUntil: row.valid_until,
        notes: row.notes,
        status: row.status,
        usedAt: row.used_at,
        createdAt: row.created_at,
        flatNumber: row.flatNumber || '',
        wing: row.wing || '',
        residentName: row.residentName || '',
        residentPhone: row.residentPhone || '',
    };
}
async function findInvitesByResident(residentId, societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return [];
    await ensureVisitorInvitesTable();
    // Auto-expire past active invites
    try {
        await pool.query(`UPDATE visitor_invites 
       SET status = 'EXPIRED' 
       WHERE society_id = ? AND status = 'ACTIVE' AND valid_until < NOW()`, [societyId]);
    }
    catch (_) { }
    const [rows] = await pool.query(`SELECT vi.*, f.flat_number as flatNumber, f.wing, u.name as residentName, u.mobile as residentPhone
     FROM visitor_invites vi
     LEFT JOIN flats f ON vi.flat_id = f.id
     LEFT JOIN users u ON vi.resident_id = u.id
     WHERE vi.resident_id = ? AND vi.society_id = ?
     ORDER BY vi.created_at DESC`, [residentId, societyId]);
    return rows.map((r) => ({
        id: r.id,
        societyId: r.society_id,
        flatId: r.flat_id,
        residentId: r.resident_id,
        visitorName: r.visitor_name,
        visitorPhone: r.visitor_phone,
        purpose: r.purpose,
        passCode: r.pass_code,
        validFrom: r.valid_from,
        validUntil: r.valid_until,
        notes: r.notes,
        status: r.status,
        usedAt: r.used_at,
        createdAt: r.created_at,
        flatNumber: r.flatNumber || '',
        wing: r.wing || '',
        residentName: r.residentName || '',
        residentPhone: r.residentPhone || '',
    }));
}
async function findInviteByCode(societyId, passCode) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return null;
    await ensureVisitorInvitesTable();
    // Auto-expire past active invites
    try {
        await pool.query(`UPDATE visitor_invites 
       SET status = 'EXPIRED' 
       WHERE society_id = ? AND status = 'ACTIVE' AND valid_until < NOW()`, [societyId]);
    }
    catch (_) { }
    const cleanCode = String(passCode).trim();
    const [rows] = await pool.query(`SELECT vi.*, f.flat_number as flatNumber, f.wing, u.name as residentName, u.mobile as residentPhone
     FROM visitor_invites vi
     LEFT JOIN flats f ON vi.flat_id = f.id
     LEFT JOIN users u ON vi.resident_id = u.id
     WHERE vi.society_id = ? AND vi.pass_code = ?
     ORDER BY vi.created_at DESC
     LIMIT 1`, [societyId, cleanCode]);
    if (!rows || rows.length === 0)
        return null;
    const r = rows[0];
    return {
        id: r.id,
        societyId: r.society_id,
        flatId: r.flat_id,
        residentId: r.resident_id,
        visitorName: r.visitor_name,
        visitorPhone: r.visitor_phone,
        purpose: r.purpose,
        passCode: r.pass_code,
        validFrom: r.valid_from,
        validUntil: r.valid_until,
        notes: r.notes,
        status: r.status,
        usedAt: r.used_at,
        createdAt: r.created_at,
        flatNumber: r.flatNumber || '',
        wing: r.wing || '',
        residentName: r.residentName || '',
        residentPhone: r.residentPhone || '',
    };
}
async function markInviteAsUsed(inviteId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    await ensureVisitorInvitesTable();
    const [result] = await pool.query(`UPDATE visitor_invites 
     SET status = 'USED', used_at = CURRENT_TIMESTAMP 
     WHERE id = ? AND status = 'ACTIVE'`, [inviteId]);
    return result.affectedRows > 0;
}
async function cancelVisitorInvite(inviteId, residentId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return false;
    await ensureVisitorInvitesTable();
    const [result] = await pool.query(`UPDATE visitor_invites 
     SET status = 'CANCELLED' 
     WHERE id = ? AND resident_id = ? AND status = 'ACTIVE'`, [inviteId, residentId]);
    return result.affectedRows > 0;
}
// =============================================================
// SERVICES & COMMUNITY DATA LAYER
// =============================================================
// In-Memory Seed Data for Fallback / Sandbox Execution
const defaultServicesSeed = [
    {
        id: 'srv_1',
        societyId: 'soc_01',
        name: 'Shri Ganesh Electricals',
        category: 'Electrician',
        serviceType: 'VENDOR',
        providerName: 'Ganesh Shinde',
        phone: '+91 98201 12345',
        alternatePhone: '+91 22 2847 1100',
        address: 'Shop 12, Chandivali Farm Road',
        description: 'Expert residential wiring, inverter repairs, MCB trippings & appliance installations.',
        rating: 4.7,
        reviewCount: 34,
        isVerified: true,
        timing: '8:00 AM – 9:00 PM',
        createdAt: new Date().toISOString(),
    },
    {
        id: 'srv_2',
        societyId: 'soc_01',
        name: 'Rahul Plumbing Works',
        category: 'Plumber',
        serviceType: 'VENDOR',
        providerName: 'Rahul Patil',
        phone: '+91 98334 56789',
        address: 'Opp. Andheri Sports Complex',
        description: 'Pipe leakages, bathroom fittings, flush tanks, water pressure pumps & water heaters.',
        rating: 4.5,
        reviewCount: 28,
        isVerified: true,
        timing: '9:00 AM – 8:00 PM',
        createdAt: new Date().toISOString(),
    },
    {
        id: 'srv_3',
        societyId: 'soc_01',
        name: 'Kone Lift Services',
        category: 'Lift AMC',
        serviceType: 'VENDOR',
        providerName: 'Kone Service Center',
        phone: '+91 22 6677 8899',
        address: 'Andheri East Service Centre',
        description: 'Official society elevator AMC, emergency breakdown assistance and bi-weekly inspections.',
        rating: 4.8,
        reviewCount: 12,
        isVerified: true,
        timing: '24/7 Emergency Support',
        createdAt: new Date().toISOString(),
    },
    {
        id: 'srv_4',
        societyId: 'soc_01',
        name: 'Mumbai AC Experts',
        category: 'AC Repair',
        serviceType: 'VENDOR',
        providerName: 'Mohammed Ansari',
        phone: '+91 98190 23456',
        address: 'Marol Naka, Andheri East',
        description: 'Split & window AC servicing, jet wash cleaning, copper pipe laying, gas refilling.',
        rating: 4.3,
        reviewCount: 45,
        isVerified: true,
        timing: '9:00 AM – 8:00 PM',
        createdAt: new Date().toISOString(),
    },
    {
        id: 'srv_5',
        societyId: 'soc_01',
        name: 'Cleanify Home Services',
        category: 'Deep Cleaning',
        serviceType: 'VENDOR',
        providerName: 'Sanjay Rawat',
        phone: '+91 98205 67890',
        address: 'Powai Plaza, Hiranandani',
        description: 'Full house deep cleaning, sofa shampooing, kitchen chimney cleaning & balcony pressure wash.',
        rating: 4.6,
        reviewCount: 22,
        isVerified: true,
        timing: '9:00 AM – 7:00 PM',
        createdAt: new Date().toISOString(),
    },
    {
        id: 'srv_6',
        societyId: 'soc_01',
        name: 'Bisleri & Kinley 20L Water Can',
        category: 'Water Can',
        serviceType: 'UTILITY',
        providerName: 'Shree Krishna Water Supplies',
        phone: '+91 98212 34567',
        address: 'Gate 2 Delivery Counter',
        description: 'Daily morning delivery of 20L sealed drinking water jars to doorstep before 8 AM.',
        rating: 4.9,
        reviewCount: 88,
        isVerified: true,
        timing: '6:00 AM – 10:00 AM',
        createdAt: new Date().toISOString(),
    },
    {
        id: 'srv_7',
        societyId: 'soc_01',
        name: 'Country Delight Milk Delivery',
        category: 'Milk Delivery',
        serviceType: 'UTILITY',
        providerName: 'Customer Desk',
        phone: '+91 96540 12345',
        address: 'Society Main Gate Drop Box',
        description: 'Fresh cow & buffalo milk, breads, curd, and organic eggs delivered daily by 7 AM.',
        rating: 4.8,
        reviewCount: 64,
        isVerified: true,
        timing: '5:30 AM – 7:30 AM',
        createdAt: new Date().toISOString(),
    },
    {
        id: 'srv_8',
        societyId: 'soc_01',
        name: 'Daily Society Housekeeping Staff',
        category: 'Maid & Housekeeping',
        serviceType: 'STAFF',
        providerName: 'Society Admin Helpdesk',
        phone: '+91 22 2847 0001',
        address: 'Estate Manager Office, Tower A',
        description: 'Police verified, RFID badged daily domestic helpers, cooks, and babysitters available for hire.',
        rating: 4.7,
        reviewCount: 40,
        isVerified: true,
        timing: '8:00 AM – 6:00 PM',
        createdAt: new Date().toISOString(),
    }
];
const defaultLostFoundSeed = [
    {
        id: 'lf_1',
        societyId: 'soc_01',
        authorId: 'usr_resident_1',
        authorName: 'Rohit Patil',
        authorFlat: 'Flat A-402',
        authorPhone: '+91 98200 11111',
        type: 'LOST',
        title: 'Brown leather wallet',
        description: 'Lost near the swimming pool area on Aug 3 evening. Contains Aadhaar card and driving license inside. Reward on return.',
        category: 'Wallet & Cards',
        location: 'Near Clubhouse / Pool area',
        incidentDate: '2026-08-03T18:30:00.000Z',
        imageUrl: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=500&auto=format&fit=crop&q=60',
        status: 'ACTIVE',
        createdAt: '2026-08-03T19:00:00.000Z',
    },
    {
        id: 'lf_2',
        societyId: 'soc_01',
        authorId: 'usr_guard_1',
        authorName: 'Ganesh Kale (Security)',
        authorFlat: 'Main Security Gate',
        authorPhone: '+91 98200 22222',
        type: 'FOUND',
        title: 'Car keys (Honda logo)',
        description: 'Found near Wing X basement parking entrance on Aug 2 morning. Has red keychain. Contact security cabin to claim with proof.',
        category: 'Keys',
        location: 'Wing X Basement Parking',
        incidentDate: '2026-08-02T08:15:00.000Z',
        imageUrl: 'https://images.unsplash.com/photo-1589148938909-4d241c91ee52?w=500&auto=format&fit=crop&q=60',
        status: 'ACTIVE',
        createdAt: '2026-08-02T09:00:00.000Z',
    },
    {
        id: 'lf_3',
        societyId: 'soc_01',
        authorId: 'usr_resident_2',
        authorName: 'Deepa Nair',
        authorFlat: 'Flat Y-301',
        authorPhone: '+91 98200 33333',
        type: 'LOST',
        title: 'Airpods Pro (white case)',
        description: 'Lost somewhere between Wing Y lobby and passenger lift 2 on Aug 1. Case has a blue silicone protective ring.',
        category: 'Electronics',
        location: 'Wing Y Lobby / Lift',
        incidentDate: '2026-08-01T17:45:00.000Z',
        imageUrl: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=500&auto=format&fit=crop&q=60',
        status: 'ACTIVE',
        createdAt: '2026-08-01T18:20:00.000Z',
    },
    {
        id: 'lf_4',
        societyId: 'soc_01',
        authorId: 'usr_staff_1',
        authorName: 'Surekha Mane (Housekeeping)',
        authorFlat: 'Estate Management',
        authorPhone: '+91 98200 44444',
        type: 'FOUND',
        title: "Child's school bag (blue Chhota Bheem)",
        description: 'Found in Wing Z terrace recreation area. Kept at society management office for collection.',
        category: 'Bags & Luggage',
        location: 'Wing Z Terrace Garden',
        incidentDate: '2026-07-31T16:00:00.000Z',
        status: 'RESOLVED',
        createdAt: '2026-07-31T17:00:00.000Z',
        updatedAt: '2026-08-01T11:00:00.000Z',
    }
];
const defaultEventsSeed = [
    {
        id: 'evt_1',
        societyId: 'soc_01',
        createdBy: 'usr_admin_1',
        title: 'Annual Independence Day & Flag Hoisting',
        description: 'Join us for the 80th Independence Day celebration. Flag hoisting at 8:30 AM sharp followed by national anthem, patriotic cultural performances by children and sweet distribution.',
        category: 'Celebration',
        eventDate: new Date(Date.now() + 5 * 86400000).toISOString(),
        endDate: new Date(Date.now() + 5 * 86400000 + 3 * 3600000).toISOString(),
        timeStr: '8:30 AM – 11:30 AM',
        venue: 'Central Amphitheater & Flagpole Lawn',
        organizer: 'NexGate Managing Committee',
        coverImage: 'https://images.unsplash.com/photo-1532375810709-75b1da00537c?w=800&auto=format&fit=crop&q=80',
        capacity: 250,
        registrationCount: 68,
        status: 'UPCOMING',
        createdAt: new Date().toISOString(),
    },
    {
        id: 'evt_2',
        societyId: 'soc_01',
        createdBy: 'usr_admin_1',
        title: 'Monsoon Tree Plantation & Green Campus Drive',
        description: 'Annual environmental plantation drive across boundary walls. Free plant saplings provided for all children and flats. Bring gardening gloves if available.',
        category: 'Community Work',
        eventDate: new Date(Date.now() + 12 * 86400000).toISOString(),
        endDate: new Date(Date.now() + 12 * 86400000 + 3 * 3600000).toISOString(),
        timeStr: '9:00 AM – 12:00 PM',
        venue: 'Society East Boundary Garden',
        organizer: 'Eco Residency Green Committee',
        coverImage: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80',
        capacity: 100,
        registrationCount: 42,
        status: 'UPCOMING',
        createdAt: new Date().toISOString(),
    },
    {
        id: 'evt_3',
        societyId: 'soc_01',
        createdBy: 'usr_admin_1',
        title: 'Society Annual General Body Meeting (AGM)',
        description: 'Review of audited annual accounts, lift modernization proposal, CCTV security upgrades, and election of new committee members.',
        category: 'Meeting',
        eventDate: new Date(Date.now() + 25 * 86400000).toISOString(),
        endDate: new Date(Date.now() + 25 * 86400000 + 3 * 3600000).toISOString(),
        timeStr: '5:00 PM – 8:00 PM',
        venue: 'Main Clubhouse Conference Hall',
        organizer: 'Society Secretary & Treasurer',
        coverImage: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&auto=format&fit=crop&q=80',
        capacity: 150,
        registrationCount: 94,
        status: 'UPCOMING',
        createdAt: new Date().toISOString(),
    },
    {
        id: 'evt_4',
        societyId: 'soc_01',
        createdBy: 'usr_admin_1',
        title: 'Summer Badminton & Table Tennis Tournament',
        description: 'Inter-tower sports championship across juniors, open and seniors categories. Trophies and certificates for all finalists.',
        category: 'Sports',
        eventDate: '2026-06-14T10:00:00.000Z',
        endDate: '2026-06-14T19:00:00.000Z',
        timeStr: '10:00 AM – 7:00 PM',
        venue: 'Indoor Sports Arena',
        organizer: 'Youth & Sports Club',
        coverImage: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&auto=format&fit=crop&q=80',
        capacity: 80,
        registrationCount: 76,
        status: 'COMPLETED',
        createdAt: '2026-06-01T10:00:00.000Z',
    }
];
let inMemoryServices = [...defaultServicesSeed];
let inMemoryLostFound = [...defaultLostFoundSeed];
let inMemoryEvents = [...defaultEventsSeed];
let inMemoryEventRegistrations = [];
let communityTablesReadyPool = null;
async function ensureServicesAndCommunityTables() {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool)
        return;
    if (communityTablesReadyPool === pool)
        return;
    try {
        await pool.query(`
      CREATE TABLE IF NOT EXISTS \`society_services\` (
        \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
        \`society_id\` VARCHAR(64) NOT NULL,
        \`name\` VARCHAR(255) NOT NULL,
        \`category\` VARCHAR(64) NOT NULL,
        \`service_type\` VARCHAR(32) NOT NULL DEFAULT 'VENDOR',
        \`provider_name\` VARCHAR(255) DEFAULT NULL,
        \`phone\` VARCHAR(32) NOT NULL,
        \`alternate_phone\` VARCHAR(32) DEFAULT NULL,
        \`address\` TEXT DEFAULT NULL,
        \`description\` TEXT DEFAULT NULL,
        \`rating\` DECIMAL(3,1) NOT NULL DEFAULT 4.5,
        \`review_count\` INT NOT NULL DEFAULT 0,
        \`is_verified\` TINYINT(1) NOT NULL DEFAULT 1,
        \`timing\` VARCHAR(128) DEFAULT '9:00 AM – 8:00 PM',
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
        await pool.query(`
      CREATE TABLE IF NOT EXISTS \`lost_found_items\` (
        \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
        \`society_id\` VARCHAR(64) NOT NULL,
        \`author_id\` VARCHAR(64) NOT NULL,
        \`author_name\` VARCHAR(255) NOT NULL,
        \`author_flat\` VARCHAR(64) NOT NULL,
        \`author_phone\` VARCHAR(32) DEFAULT NULL,
        \`type\` ENUM('LOST', 'FOUND') NOT NULL,
        \`title\` VARCHAR(255) NOT NULL,
        \`description\` TEXT NOT NULL,
        \`category\` VARCHAR(64) NOT NULL,
        \`location\` VARCHAR(255) NOT NULL,
        \`incident_date\` DATETIME NOT NULL,
        \`image_url\` TEXT DEFAULT NULL,
        \`status\` ENUM('ACTIVE', 'RESOLVED', 'CLOSED') NOT NULL DEFAULT 'ACTIVE',
        \`moderation_status\` VARCHAR(20) NOT NULL DEFAULT 'APPROVED',
        \`moderation_reason\` TEXT DEFAULT NULL,
        \`moderated_by\` VARCHAR(64) DEFAULT NULL,
        \`moderated_at\` DATETIME NULL DEFAULT NULL,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` DATETIME NULL DEFAULT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
        await pool.query(`ALTER TABLE lost_found_items ADD COLUMN moderation_status VARCHAR(20) NOT NULL DEFAULT 'APPROVED'`).catch(() => { });
        await pool.query(`ALTER TABLE lost_found_items ADD COLUMN moderation_reason TEXT NULL DEFAULT NULL`).catch(() => { });
        await pool.query(`ALTER TABLE lost_found_items ADD COLUMN moderated_by VARCHAR(64) NULL DEFAULT NULL`).catch(() => { });
        await pool.query(`ALTER TABLE lost_found_items ADD COLUMN moderated_at DATETIME NULL DEFAULT NULL`).catch(() => { });
        await pool.query(`
      CREATE TABLE IF NOT EXISTS \`content_reports\` (
        \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
        \`society_id\` VARCHAR(64) NOT NULL,
        \`target_type\` VARCHAR(32) NOT NULL DEFAULT 'LOST_FOUND',
        \`target_id\` VARCHAR(64) NOT NULL,
        \`reported_user_id\` VARCHAR(64) NOT NULL,
        \`reporter_user_id\` VARCHAR(64) NOT NULL,
        \`reason\` VARCHAR(64) NOT NULL,
        \`details\` TEXT DEFAULT NULL,
        \`status\` VARCHAR(32) NOT NULL DEFAULT 'PENDING',
        \`resolution_notes\` TEXT DEFAULT NULL,
        \`reviewed_by\` VARCHAR(64) DEFAULT NULL,
        \`reviewed_at\` DATETIME NULL DEFAULT NULL,
        \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
        await pool.query(`
      CREATE TABLE IF NOT EXISTS \`blocked_users\` (
        \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
        \`society_id\` VARCHAR(64) NOT NULL,
        \`blocker_user_id\` VARCHAR(64) NOT NULL,
        \`blocked_user_id\` VARCHAR(64) NOT NULL,
        \`reason\` VARCHAR(255) DEFAULT NULL,
        \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_blocker_blocked (blocker_user_id, blocked_user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
        await pool.query(`
      CREATE TABLE IF NOT EXISTS \`moderation_actions\` (
        \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
        \`society_id\` VARCHAR(64) NOT NULL,
        \`report_id\` VARCHAR(64) DEFAULT NULL,
        \`target_type\` VARCHAR(32) NOT NULL,
        \`target_id\` VARCHAR(64) NOT NULL,
        \`target_user_id\` VARCHAR(64) DEFAULT NULL,
        \`action\` VARCHAR(48) NOT NULL,
        \`reason\` TEXT DEFAULT NULL,
        \`moderator_id\` VARCHAR(64) NOT NULL,
        \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
        // Ensure moderation tables match existing users table collation on MySQL 8
        await (0, mysql_1.syncModerationTableCollations)(pool);
        await pool.query(`
      CREATE TABLE IF NOT EXISTS \`society_events\` (
        \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
        \`society_id\` VARCHAR(64) NOT NULL,
        \`created_by\` VARCHAR(64) NOT NULL,
        \`title\` VARCHAR(255) NOT NULL,
        \`description\` TEXT NOT NULL,
        \`category\` VARCHAR(64) NOT NULL DEFAULT 'Celebration',
        \`event_date\` DATETIME NOT NULL,
        \`end_date\` DATETIME NULL DEFAULT NULL,
        \`time_str\` VARCHAR(64) NOT NULL,
        \`venue\` VARCHAR(255) NOT NULL,
        \`organizer\` VARCHAR(255) NOT NULL DEFAULT 'Society Committee',
        \`cover_image\` TEXT DEFAULT NULL,
        \`capacity\` INT NOT NULL DEFAULT 0,
        \`registration_count\` INT NOT NULL DEFAULT 0,
        \`status\` ENUM('UPCOMING', 'ONGOING', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'UPCOMING',
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
        await pool.query(`
      CREATE TABLE IF NOT EXISTS \`event_registrations\` (
        \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
        \`event_id\` VARCHAR(64) NOT NULL,
        \`user_id\` VARCHAR(64) NOT NULL,
        \`user_name\` VARCHAR(255) NOT NULL,
        \`user_flat\` VARCHAR(64) NOT NULL,
        \`user_phone\` VARCHAR(32) DEFAULT NULL,
        \`guest_count\` INT NOT NULL DEFAULT 1,
        \`status\` ENUM('REGISTERED', 'CANCELLED') NOT NULL DEFAULT 'REGISTERED',
        \`registered_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY \`uk_event_user\` (\`event_id\`, \`user_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
        // Check if society_services has initial rows; if empty, seed defaults
        const [existingServices] = await pool.query('SELECT COUNT(*) as count FROM society_services');
        if (existingServices && existingServices[0]?.count === 0) {
            console.log('[DB] Seeding initial verified society services...');
            for (const s of defaultServicesSeed) {
                await pool.query(`INSERT INTO society_services 
           (id, society_id, name, category, service_type, provider_name, phone, alternate_phone, address, description, rating, review_count, is_verified, timing)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [s.id, s.societyId, s.name, s.category, s.serviceType, s.providerName || null, s.phone, s.alternatePhone || null, s.address || null, s.description || null, s.rating, s.reviewCount, s.isVerified ? 1 : 0, s.timing || null]);
            }
        }
        // Check if lost_found_items has initial rows; if empty, seed defaults
        const [existingLF] = await pool.query('SELECT COUNT(*) as count FROM lost_found_items');
        if (existingLF && existingLF[0]?.count === 0) {
            console.log('[DB] Seeding initial lost & found items...');
            for (const lf of defaultLostFoundSeed) {
                await pool.query(`INSERT INTO lost_found_items 
           (id, society_id, author_id, author_name, author_flat, author_phone, type, title, description, category, location, incident_date, image_url, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [lf.id, lf.societyId, lf.authorId, lf.authorName, lf.authorFlat, lf.authorPhone || null, lf.type, lf.title, lf.description, lf.category, lf.location, new Date(lf.incidentDate), lf.imageUrl || null, lf.status]);
            }
        }
        // Check if society_events has initial rows; if empty, seed defaults
        const [existingEvents] = await pool.query('SELECT COUNT(*) as count FROM society_events');
        if (existingEvents && existingEvents[0]?.count === 0) {
            console.log('[DB] Seeding initial society events...');
            for (const e of defaultEventsSeed) {
                await pool.query(`INSERT INTO society_events 
           (id, society_id, created_by, title, description, category, event_date, end_date, time_str, venue, organizer, cover_image, capacity, registration_count, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [e.id, e.societyId, e.createdBy, e.title, e.description, e.category, new Date(e.eventDate), e.endDate ? new Date(e.endDate) : null, e.timeStr, e.venue, e.organizer, e.coverImage || null, e.capacity, e.registrationCount, e.status]);
            }
        }
        communityTablesReadyPool = pool;
    }
    catch (err) {
        console.error('[DB] Error ensuring services & community tables:', err.message);
    }
}
// -------------------------------------------------------------
// 1. SERVICES CRUD
// -------------------------------------------------------------
async function getSocietyServices(societyId, params = {}) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        let list = inMemoryServices.filter(s => s.societyId === societyId);
        if (params.type && params.type.toUpperCase() !== 'ALL') {
            const targetType = params.type.toUpperCase();
            list = list.filter(s => s.serviceType === targetType || (targetType === 'VENDORS' && s.serviceType === 'VENDOR') || (targetType === 'UTILITIES' && s.serviceType === 'UTILITY') || (targetType === 'STAFF' && s.serviceType === 'STAFF'));
        }
        if (params.category && params.category !== 'All') {
            list = list.filter(s => s.category.toLowerCase() === params.category.toLowerCase());
        }
        if (params.search && params.search.trim()) {
            const q = params.search.toLowerCase();
            list = list.filter(s => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q) || (s.description && s.description.toLowerCase().includes(q)));
        }
        return list;
    }
    await ensureServicesAndCommunityTables();
    let sql = 'SELECT * FROM society_services WHERE society_id = ? ';
    const values = [societyId];
    if (params.type && params.type.toUpperCase() !== 'ALL') {
        let t = params.type.toUpperCase();
        if (t === 'VENDORS')
            t = 'VENDOR';
        if (t === 'UTILITIES')
            t = 'UTILITY';
        sql += 'AND service_type = ? ';
        values.push(t);
    }
    if (params.category && params.category !== 'All') {
        sql += 'AND category = ? ';
        values.push(params.category);
    }
    if (params.search && params.search.trim()) {
        sql += 'AND (name LIKE ? OR category LIKE ? OR description LIKE ?) ';
        const wildcard = `%${params.search.trim()}%`;
        values.push(wildcard, wildcard, wildcard);
    }
    sql += 'ORDER BY is_verified DESC, rating DESC';
    const [rows] = await pool.query(sql, values);
    return (rows || []).map((r) => ({
        id: r.id,
        societyId: r.society_id,
        name: r.name,
        category: r.category,
        serviceType: r.service_type,
        providerName: r.provider_name,
        phone: r.phone,
        alternatePhone: r.alternate_phone,
        address: r.address,
        description: r.description,
        rating: parseFloat(r.rating) || 4.5,
        reviewCount: r.review_count || 0,
        isVerified: Boolean(r.is_verified),
        timing: r.timing,
        createdAt: r.created_at,
    }));
}
async function getSocietyServiceById(id, societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        return inMemoryServices.find(s => s.id === id && s.societyId === societyId) || null;
    }
    await ensureServicesAndCommunityTables();
    const [rows] = await pool.query('SELECT * FROM society_services WHERE id = ? AND society_id = ? LIMIT 1', [id, societyId]);
    if (!rows || rows.length === 0)
        return null;
    const r = rows[0];
    return {
        id: r.id,
        societyId: r.society_id,
        name: r.name,
        category: r.category,
        serviceType: r.service_type,
        providerName: r.provider_name,
        phone: r.phone,
        alternatePhone: r.alternate_phone,
        address: r.address,
        description: r.description,
        rating: parseFloat(r.rating) || 4.5,
        reviewCount: r.review_count || 0,
        isVerified: Boolean(r.is_verified),
        timing: r.timing,
        createdAt: r.created_at,
    };
}
async function createSocietyService(data) {
    const id = `srv_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`;
    const row = {
        id,
        societyId: data.societyId,
        name: data.name.trim(),
        category: data.category.trim(),
        serviceType: data.serviceType || 'VENDOR',
        providerName: data.providerName?.trim(),
        phone: data.phone.trim(),
        alternatePhone: data.alternatePhone?.trim(),
        address: data.address?.trim(),
        description: data.description?.trim(),
        rating: data.rating ?? 4.5,
        reviewCount: 0,
        isVerified: data.isVerified ?? true,
        timing: data.timing?.trim() || '9:00 AM – 8:00 PM',
        createdAt: new Date().toISOString(),
    };
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        inMemoryServices.unshift(row);
        return row;
    }
    await ensureServicesAndCommunityTables();
    await pool.query(`INSERT INTO society_services 
     (id, society_id, name, category, service_type, provider_name, phone, alternate_phone, address, description, rating, review_count, is_verified, timing)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [row.id, row.societyId, row.name, row.category, row.serviceType, row.providerName || null, row.phone, row.alternatePhone || null, row.address || null, row.description || null, row.rating, row.reviewCount, row.isVerified ? 1 : 0, row.timing || null]);
    return row;
}
async function deleteSocietyService(id, societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const idx = inMemoryServices.findIndex(s => s.id === id && s.societyId === societyId);
        if (idx === -1)
            return false;
        inMemoryServices.splice(idx, 1);
        return true;
    }
    await ensureServicesAndCommunityTables();
    const [res] = await pool.query('DELETE FROM society_services WHERE id = ? AND society_id = ?', [id, societyId]);
    return res.affectedRows > 0;
}
// -------------------------------------------------------------
// 2. LOST & FOUND CRUD
// -------------------------------------------------------------
async function getLostFoundItems(societyId, params = {}) {
    const isResidentView = !params.includeModerated &&
        String(params.viewerRole || 'RESIDENT').toUpperCase() === 'RESIDENT';
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        let list = inMemoryLostFound.filter(i => i.societyId === societyId);
        if (isResidentView) {
            const blockedSet = new Set(params.viewerUserId
                ? inMemoryBlockedUsers
                    .filter(b => b.societyId === societyId && b.blockerId === params.viewerUserId)
                    .map(b => b.blockedUserId)
                : []);
            list = list.filter(i => {
                const mod = (i.moderationStatus || 'APPROVED').toUpperCase();
                if (mod === 'HIDDEN' || mod === 'REMOVED')
                    return false;
                if (blockedSet.has(i.authorId))
                    return false;
                if (suspendedInMemoryUserIds.has(i.authorId))
                    return false;
                return true;
            });
        }
        if (params.type && params.type !== 'ALL') {
            list = list.filter(i => i.type.toUpperCase() === params.type.toUpperCase());
        }
        if (params.status && params.status !== 'ALL') {
            list = list.filter(i => i.status.toUpperCase() === params.status.toUpperCase());
        }
        if (params.search && params.search.trim()) {
            const q = params.search.toLowerCase();
            list = list.filter(i => i.title.toLowerCase().includes(q) || i.description.toLowerCase().includes(q) || i.location.toLowerCase().includes(q));
        }
        return list;
    }
    await ensureServicesAndCommunityTables();
    let sql = 'SELECT * FROM lost_found_items WHERE society_id = ? ';
    const values = [societyId];
    if (isResidentView) {
        sql += "AND COALESCE(moderation_status, 'APPROVED') NOT IN ('HIDDEN', 'REMOVED') ";
        sql += "AND author_id NOT IN (SELECT id FROM users WHERE society_id = ? AND UPPER(status) != 'ACTIVE') ";
        values.push(societyId);
        if (params.viewerUserId) {
            sql += 'AND author_id NOT IN (SELECT blocked_user_id FROM blocked_users WHERE society_id = ? AND blocker_user_id = ?) ';
            values.push(societyId, params.viewerUserId);
        }
    }
    if (params.type && params.type !== 'ALL') {
        sql += 'AND type = ? ';
        values.push(params.type.toUpperCase());
    }
    if (params.status && params.status !== 'ALL') {
        sql += 'AND status = ? ';
        values.push(params.status.toUpperCase());
    }
    if (params.search && params.search.trim()) {
        sql += 'AND (title LIKE ? OR description LIKE ? OR location LIKE ?) ';
        const wildcard = `%${params.search.trim()}%`;
        values.push(wildcard, wildcard, wildcard);
    }
    sql += 'ORDER BY incident_date DESC, created_at DESC';
    const [rows] = await pool.query(sql, values);
    return (rows || []).map((r) => ({
        id: r.id,
        societyId: r.society_id,
        authorId: r.author_id,
        authorName: r.author_name,
        authorFlat: r.author_flat,
        authorPhone: r.author_phone,
        type: r.type,
        title: r.title,
        description: r.description,
        category: r.category,
        location: r.location,
        incidentDate: r.incident_date,
        imageUrl: r.image_url,
        status: r.status,
        moderationStatus: (r.moderation_status || 'APPROVED'),
        moderationReason: r.moderation_reason || undefined,
        moderatedBy: r.moderated_by || undefined,
        moderatedAt: r.moderated_at || undefined,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
    }));
}
async function getLostFoundItemById(id, societyId, options = {}) {
    const isResidentView = String(options.viewerRole || 'RESIDENT').toUpperCase() === 'RESIDENT';
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const item = inMemoryLostFound.find(i => i.id === id && i.societyId === societyId) || null;
        if (!item)
            return null;
        if (isResidentView) {
            const mod = (item.moderationStatus || 'APPROVED').toUpperCase();
            if (mod === 'HIDDEN' || mod === 'REMOVED')
                return null;
            if (suspendedInMemoryUserIds.has(item.authorId))
                return null;
            if (options.viewerUserId &&
                inMemoryBlockedUsers.some(b => b.societyId === societyId && b.blockerId === options.viewerUserId && b.blockedUserId === item.authorId)) {
                return null;
            }
        }
        return item;
    }
    await ensureServicesAndCommunityTables();
    let sql = 'SELECT * FROM lost_found_items WHERE id = ? AND society_id = ? ';
    const params = [id, societyId];
    if (isResidentView) {
        sql += "AND COALESCE(moderation_status, 'APPROVED') NOT IN ('HIDDEN', 'REMOVED') ";
        sql += "AND author_id NOT IN (SELECT id FROM users WHERE society_id = ? AND UPPER(status) != 'ACTIVE') ";
        params.push(societyId);
        if (options.viewerUserId) {
            sql += 'AND author_id NOT IN (SELECT blocked_user_id FROM blocked_users WHERE society_id = ? AND blocker_user_id = ?) ';
            params.push(societyId, options.viewerUserId);
        }
    }
    sql += 'LIMIT 1';
    const [rows] = await pool.query(sql, params);
    if (!rows || rows.length === 0)
        return null;
    const r = rows[0];
    return {
        id: r.id,
        societyId: r.society_id,
        authorId: r.author_id,
        authorName: r.author_name,
        authorFlat: r.author_flat,
        authorPhone: r.author_phone,
        type: r.type,
        title: r.title,
        description: r.description,
        category: r.category,
        location: r.location,
        incidentDate: r.incident_date,
        imageUrl: r.image_url,
        status: r.status,
        moderationStatus: (r.moderation_status || 'APPROVED'),
        moderationReason: r.moderation_reason || undefined,
        moderatedBy: r.moderated_by || undefined,
        moderatedAt: r.moderated_at || undefined,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
    };
}
async function createLostFoundItem(data) {
    const id = `lf_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`;
    const incidentDate = data.incidentDate ? new Date(data.incidentDate).toISOString() : new Date().toISOString();
    const row = {
        id,
        societyId: data.societyId,
        authorId: data.authorId,
        authorName: data.authorName,
        authorFlat: data.authorFlat,
        authorPhone: data.authorPhone,
        type: data.type,
        title: data.title.trim(),
        description: data.description.trim(),
        category: data.category.trim(),
        location: data.location.trim(),
        incidentDate,
        imageUrl: data.imageUrl,
        status: 'ACTIVE',
        moderationStatus: 'APPROVED',
        createdAt: new Date().toISOString(),
    };
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        inMemoryLostFound.unshift(row);
        return row;
    }
    await ensureServicesAndCommunityTables();
    await pool.query(`INSERT INTO lost_found_items 
     (id, society_id, author_id, author_name, author_flat, author_phone, type, title, description, category, location, incident_date, image_url, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`, [row.id, row.societyId, row.authorId, row.authorName, row.authorFlat, row.authorPhone || null, row.type, row.title, row.description, row.category, row.location, new Date(row.incidentDate), row.imageUrl || null]);
    return row;
}
async function updateLostFoundStatus(id, societyId, authorId, status, isAdmin = false) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const item = inMemoryLostFound.find(i => i.id === id && i.societyId === societyId);
        if (!item)
            return false;
        if (!isAdmin && item.authorId !== authorId)
            return false;
        item.status = status;
        item.updatedAt = new Date().toISOString();
        return true;
    }
    await ensureServicesAndCommunityTables();
    const sql = isAdmin
        ? `UPDATE lost_found_items SET status = ?, updated_at = NOW() WHERE id = ? AND society_id = ?`
        : `UPDATE lost_found_items SET status = ?, updated_at = NOW() WHERE id = ? AND society_id = ? AND author_id = ?`;
    const params = isAdmin ? [status, id, societyId] : [status, id, societyId, authorId];
    const [result] = await pool.query(sql, params);
    return result.affectedRows > 0;
}
async function deleteLostFoundItem(id, societyId, authorId, isAdmin = false) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const idx = inMemoryLostFound.findIndex(i => i.id === id && i.societyId === societyId);
        if (idx === -1)
            return false;
        if (!isAdmin && inMemoryLostFound[idx].authorId !== authorId)
            return false;
        inMemoryLostFound.splice(idx, 1);
        return true;
    }
    await ensureServicesAndCommunityTables();
    const sql = isAdmin
        ? `DELETE FROM lost_found_items WHERE id = ? AND society_id = ?`
        : `DELETE FROM lost_found_items WHERE id = ? AND society_id = ? AND author_id = ?`;
    const params = isAdmin ? [id, societyId] : [id, societyId, authorId];
    const [result] = await pool.query(sql, params);
    return result.affectedRows > 0;
}
// -------------------------------------------------------------
// 3. SOCIETY EVENTS & REGISTRATIONS CRUD
// -------------------------------------------------------------
async function getSocietyEvents(societyId, filter = 'upcoming', userId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const now = new Date();
        let list = inMemoryEvents.filter(e => e.societyId === societyId);
        if (filter === 'upcoming') {
            list = list.filter(e => new Date(e.eventDate) >= now && e.status !== 'CANCELLED');
        }
        else if (filter === 'past') {
            list = list.filter(e => new Date(e.eventDate) < now || e.status === 'COMPLETED');
        }
        if (userId) {
            list = list.map(e => {
                const reg = inMemoryEventRegistrations.find(r => r.eventId === e.id && r.userId === userId && r.status === 'REGISTERED');
                return {
                    ...e,
                    isRegistered: Boolean(reg),
                    guestCount: reg?.guestCount,
                };
            });
        }
        return list;
    }
    await ensureServicesAndCommunityTables();
    let sql = `
    SELECT e.*, 
           (CASE WHEN r.id IS NOT NULL THEN 1 ELSE 0 END) as is_user_registered,
           r.guest_count as user_guest_count
    FROM society_events e
    LEFT JOIN event_registrations r ON e.id = r.event_id AND r.user_id = ? AND r.status = 'REGISTERED'
    WHERE e.society_id = ?
  `;
    const params = [userId || 'none', societyId];
    if (filter === 'upcoming') {
        sql += " AND e.event_date >= NOW() AND e.status != 'CANCELLED' ORDER BY e.event_date ASC";
    }
    else if (filter === 'past') {
        sql += " AND (e.event_date < NOW() OR e.status = 'COMPLETED') ORDER BY e.event_date DESC";
    }
    else {
        sql += " ORDER BY e.event_date DESC";
    }
    const [rows] = await pool.query(sql, params);
    return (rows || []).map((r) => ({
        id: r.id,
        societyId: r.society_id,
        createdBy: r.created_by,
        title: r.title,
        description: r.description,
        category: r.category,
        eventDate: r.event_date,
        endDate: r.end_date,
        timeStr: r.time_str,
        venue: r.venue,
        organizer: r.organizer,
        coverImage: r.cover_image,
        capacity: r.capacity || 0,
        registrationCount: r.registration_count || 0,
        status: r.status,
        createdAt: r.created_at,
        isRegistered: Boolean(r.is_user_registered),
        guestCount: r.user_guest_count,
    }));
}
async function getSocietyEventById(id, societyId, userId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const e = inMemoryEvents.find(ev => ev.id === id && ev.societyId === societyId);
        if (!e)
            return null;
        const reg = userId ? inMemoryEventRegistrations.find(r => r.eventId === id && r.userId === userId && r.status === 'REGISTERED') : undefined;
        return {
            ...e,
            isRegistered: Boolean(reg),
            guestCount: reg?.guestCount,
        };
    }
    await ensureServicesAndCommunityTables();
    const [rows] = await pool.query(`
    SELECT e.*, 
           (CASE WHEN r.id IS NOT NULL THEN 1 ELSE 0 END) as is_user_registered,
           r.guest_count as user_guest_count
    FROM society_events e
    LEFT JOIN event_registrations r ON e.id = r.event_id AND r.user_id = ? AND r.status = 'REGISTERED'
    WHERE e.id = ? AND e.society_id = ? LIMIT 1
  `, [userId || 'none', id, societyId]);
    if (!rows || rows.length === 0)
        return null;
    const r = rows[0];
    return {
        id: r.id,
        societyId: r.society_id,
        createdBy: r.created_by,
        title: r.title,
        description: r.description,
        category: r.category,
        eventDate: r.event_date,
        endDate: r.end_date,
        timeStr: r.time_str,
        venue: r.venue,
        organizer: r.organizer,
        coverImage: r.cover_image,
        capacity: r.capacity || 0,
        registrationCount: r.registration_count || 0,
        status: r.status,
        createdAt: r.created_at,
        isRegistered: Boolean(r.is_user_registered),
        guestCount: r.user_guest_count,
    };
}
async function registerForEvent(eventId, user, guestCount = 1) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const event = inMemoryEvents.find(e => e.id === eventId && e.societyId === user.societyId);
        if (!event)
            return { success: false, error: 'Event not found' };
        if (event.status === 'CANCELLED' || event.status === 'COMPLETED') {
            return { success: false, error: 'Event is no longer accepting registrations' };
        }
        const existing = inMemoryEventRegistrations.find(r => r.eventId === eventId && r.userId === user.id && r.status === 'REGISTERED');
        if (existing) {
            return { success: false, error: 'You are already registered for this event' };
        }
        if (event.capacity > 0 && event.registrationCount + guestCount > event.capacity) {
            return { success: false, error: 'Event has reached maximum capacity' };
        }
        const regId = `reg_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`;
        const newReg = {
            id: regId,
            eventId,
            userId: user.id,
            userName: user.name,
            userFlat: user.flat,
            userPhone: user.phone,
            guestCount,
            status: 'REGISTERED',
            registeredAt: new Date().toISOString(),
        };
        inMemoryEventRegistrations.push(newReg);
        event.registrationCount += guestCount;
        return { success: true, registration: newReg };
    }
    await ensureServicesAndCommunityTables();
    // Check event exists in caller's society & capacity
    const [eventRows] = await pool.query('SELECT * FROM society_events WHERE id = ? AND society_id = ? LIMIT 1', [eventId, user.societyId]);
    if (!eventRows || eventRows.length === 0) {
        return { success: false, error: 'Event not found' };
    }
    const event = eventRows[0];
    if (event.status === 'CANCELLED' || event.status === 'COMPLETED') {
        return { success: false, error: 'Event is no longer accepting registrations' };
    }
    if (event.capacity > 0 && event.registration_count + guestCount > event.capacity) {
        return { success: false, error: 'Event has reached maximum capacity' };
    }
    // Check duplicate registration
    const [existing] = await pool.query('SELECT * FROM event_registrations WHERE event_id = ? AND user_id = ? AND status = "REGISTERED" LIMIT 1', [eventId, user.id]);
    if (existing && existing.length > 0) {
        return { success: false, error: 'You are already registered for this event' };
    }
    const regId = `reg_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`;
    await pool.query(`INSERT INTO event_registrations (id, event_id, user_id, user_name, user_flat, user_phone, guest_count, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'REGISTERED')
     ON DUPLICATE KEY UPDATE status = 'REGISTERED', guest_count = VALUES(guest_count), registered_at = CURRENT_TIMESTAMP`, [regId, eventId, user.id, user.name, user.flat, user.phone || null, guestCount]);
    // Increment count
    await pool.query('UPDATE society_events SET registration_count = registration_count + ? WHERE id = ?', [guestCount, eventId]);
    return {
        success: true,
        registration: {
            id: regId,
            eventId,
            userId: user.id,
            userName: user.name,
            userFlat: user.flat,
            userPhone: user.phone,
            guestCount,
            status: 'REGISTERED',
            registeredAt: new Date().toISOString(),
        }
    };
}
async function cancelEventRegistration(eventId, userId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const reg = inMemoryEventRegistrations.find(r => r.eventId === eventId && r.userId === userId && r.status === 'REGISTERED');
        if (!reg)
            return false;
        reg.status = 'CANCELLED';
        const event = inMemoryEvents.find(e => e.id === eventId);
        if (event) {
            event.registrationCount = Math.max(0, event.registrationCount - reg.guestCount);
        }
        return true;
    }
    await ensureServicesAndCommunityTables();
    const [regRows] = await pool.query('SELECT * FROM event_registrations WHERE event_id = ? AND user_id = ? AND status = "REGISTERED" LIMIT 1', [eventId, userId]);
    if (!regRows || regRows.length === 0)
        return false;
    const guestCount = regRows[0].guest_count || 1;
    const [res] = await pool.query('UPDATE event_registrations SET status = "CANCELLED" WHERE event_id = ? AND user_id = ?', [eventId, userId]);
    if (res.affectedRows > 0) {
        await pool.query('UPDATE society_events SET registration_count = GREATEST(0, registration_count - ?) WHERE id = ?', [guestCount, eventId]);
        return true;
    }
    return false;
}
async function createSocietyEvent(data) {
    const id = `evt_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`;
    const row = {
        id,
        societyId: data.societyId,
        createdBy: data.createdBy,
        title: data.title.trim(),
        description: data.description.trim(),
        category: data.category.trim(),
        eventDate: new Date(data.eventDate).toISOString(),
        endDate: data.endDate ? new Date(data.endDate).toISOString() : undefined,
        timeStr: data.timeStr.trim(),
        venue: data.venue.trim(),
        organizer: data.organizer.trim(),
        coverImage: data.coverImage,
        capacity: data.capacity || 0,
        registrationCount: 0,
        status: 'UPCOMING',
        createdAt: new Date().toISOString(),
    };
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        inMemoryEvents.unshift(row);
        return row;
    }
    await ensureServicesAndCommunityTables();
    await pool.query(`INSERT INTO society_events 
     (id, society_id, created_by, title, description, category, event_date, end_date, time_str, venue, organizer, cover_image, capacity, registration_count, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'UPCOMING')`, [row.id, row.societyId, row.createdBy, row.title, row.description, row.category, new Date(row.eventDate), row.endDate ? new Date(row.endDate) : null, row.timeStr, row.venue, row.organizer, row.coverImage || null, row.capacity]);
    return row;
}
async function updateSocietyEvent(id, societyId, data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const idx = inMemoryEvents.findIndex(e => e.id === id && e.societyId === societyId);
        if (idx === -1)
            return false;
        inMemoryEvents[idx] = { ...inMemoryEvents[idx], ...data };
        return true;
    }
    await ensureServicesAndCommunityTables();
    const updates = [];
    const values = [];
    if (data.title) {
        updates.push('title = ?');
        values.push(data.title.trim());
    }
    if (data.description) {
        updates.push('description = ?');
        values.push(data.description.trim());
    }
    if (data.category) {
        updates.push('category = ?');
        values.push(data.category.trim());
    }
    if (data.timeStr) {
        updates.push('time_str = ?');
        values.push(data.timeStr.trim());
    }
    if (data.venue) {
        updates.push('venue = ?');
        values.push(data.venue.trim());
    }
    if (data.organizer) {
        updates.push('organizer = ?');
        values.push(data.organizer.trim());
    }
    if (data.coverImage !== undefined) {
        updates.push('cover_image = ?');
        values.push(data.coverImage);
    }
    if (data.capacity !== undefined) {
        updates.push('capacity = ?');
        values.push(data.capacity);
    }
    if (data.status) {
        updates.push('status = ?');
        values.push(data.status);
    }
    if (updates.length === 0)
        return true;
    values.push(id, societyId);
    const [res] = await pool.query(`UPDATE society_events SET ${updates.join(', ')} WHERE id = ? AND society_id = ?`, values);
    return res.affectedRows > 0;
}
async function deleteSocietyEvent(id, societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const idx = inMemoryEvents.findIndex(e => e.id === id && e.societyId === societyId);
        if (idx === -1)
            return false;
        inMemoryEvents.splice(idx, 1);
        return true;
    }
    await ensureServicesAndCommunityTables();
    const [res] = await pool.query('DELETE FROM society_events WHERE id = ? AND society_id = ?', [id, societyId]);
    return res.affectedRows > 0;
}
// -------------------------------------------------------------
// 4. UGC MODERATION, CONTENT FILTERING & USER BLOCKING (GUIDELINE 1.2)
// -------------------------------------------------------------
exports.ALLOWED_REPORT_REASONS = [
    'SPAM',
    'HARASSMENT',
    'INAPPROPRIATE',
    'SCAM_FRAUD',
    'IMPERSONATION',
    'OTHER',
];
exports.AUTO_HIDE_REPORT_THRESHOLD = 3;
const OBJECTIONABLE_TERMS_REGEX = /\b(fuck|fucking|shit|bitch|asshole|bastard|slut|whore|dickhead|motherfucker|madarchod|behenchod|bhosdike|chutiya|harami|kamina|rape|kill\s+yourself|kys|nude|porn|xxx)\b/i;
const EXTERNAL_SPAM_LINK_REGEX = /(https?:\/\/\S+|www\.\S+|bit\.ly\/\S+|t\.me\/\S+|wa\.me\/\S+)/i;
const REPEATED_CHAR_SPAM_REGEX = /(.)\1{9,}/;
const inMemoryContentReports = [];
const inMemoryBlockedUsers = [];
const inMemoryModerationActions = [];
const suspendedInMemoryUserIds = new Set();
function _resetCommunityModerationInMemoryState() {
    inMemoryContentReports.length = 0;
    inMemoryBlockedUsers.length = 0;
    inMemoryModerationActions.length = 0;
    suspendedInMemoryUserIds.clear();
}
function _seedInMemoryLostFoundForTest(item) {
    const existingIdx = inMemoryLostFound.findIndex(i => i.id === item.id);
    if (existingIdx >= 0) {
        inMemoryLostFound[existingIdx] = item;
    }
    else {
        inMemoryLostFound.unshift(item);
    }
}
function validateUgcText(input) {
    const title = (input.title || '').trim();
    const description = (input.description || '').trim();
    const location = (input.location || '').trim();
    if (title.length < 3 || title.length > 120) {
        return {
            ok: false,
            code: 'VALIDATION_ERROR',
            message: 'Title must be between 3 and 120 characters.',
        };
    }
    if (description.length < 5 || description.length > 1000) {
        return {
            ok: false,
            code: 'VALIDATION_ERROR',
            message: 'Description must be between 5 and 1000 characters.',
        };
    }
    if (input.location !== undefined && (location.length < 2 || location.length > 120)) {
        return {
            ok: false,
            code: 'VALIDATION_ERROR',
            message: 'Location must be between 2 and 120 characters.',
        };
    }
    const combined = `${title}\n${description}\n${location}`;
    if (OBJECTIONABLE_TERMS_REGEX.test(combined)) {
        return {
            ok: false,
            code: 'CONTENT_POLICY_VIOLATION',
            message: 'Your post appears to contain abusive or objectionable language and cannot be published under NexGate Community Guidelines.',
        };
    }
    if (EXTERNAL_SPAM_LINK_REGEX.test(combined)) {
        return {
            ok: false,
            code: 'CONTENT_POLICY_VIOLATION',
            message: 'External links and promotional URLs are not permitted in community Lost & Found posts.',
        };
    }
    if (REPEATED_CHAR_SPAM_REGEX.test(combined)) {
        return {
            ok: false,
            code: 'CONTENT_POLICY_VIOLATION',
            message: 'Repeated-character spam is not allowed in community posts.',
        };
    }
    return { ok: true };
}
async function createContentReport(data) {
    const targetType = (data.targetType || 'LOST_FOUND').toUpperCase();
    const normalizedReason = String(data.reason || '').trim().toUpperCase();
    if (!exports.ALLOWED_REPORT_REASONS.includes(normalizedReason)) {
        return {
            success: false,
            statusCode: 400,
            code: 'INVALID_REASON',
            message: `Report reason must be one of: ${exports.ALLOWED_REPORT_REASONS.join(', ')}`,
        };
    }
    const cleanDetails = data.details ? String(data.details).trim().slice(0, 1000) : undefined;
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const post = inMemoryLostFound.find(i => i.id === data.targetId && i.societyId === data.societyId);
        if (!post) {
            return {
                success: false,
                statusCode: 404,
                code: 'NOT_FOUND',
                message: 'Reported post was not found in your society.',
            };
        }
        if (post.authorId === data.reporterUserId) {
            return {
                success: false,
                statusCode: 400,
                code: 'CANNOT_REPORT_OWN_CONTENT',
                message: 'You cannot report your own post.',
            };
        }
        const existing = inMemoryContentReports.find(r => r.societyId === data.societyId &&
            r.targetType === targetType &&
            r.targetId === data.targetId &&
            r.reporterId === data.reporterUserId &&
            r.status === 'PENDING');
        if (existing) {
            return {
                success: false,
                statusCode: 409,
                code: 'DUPLICATE_REPORT',
                message: 'You have already reported this post. Our moderation team is reviewing it.',
            };
        }
        const nowIso = new Date().toISOString();
        const report = {
            id: `rep_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`,
            societyId: data.societyId,
            targetType,
            targetId: data.targetId,
            reportedUserId: post.authorId,
            reporterId: data.reporterUserId,
            reason: normalizedReason,
            details: cleanDetails,
            status: 'PENDING',
            createdAt: nowIso,
            updatedAt: nowIso,
        };
        inMemoryContentReports.unshift(report);
        const distinctReporters = new Set(inMemoryContentReports
            .filter(r => r.societyId === data.societyId &&
            r.targetType === targetType &&
            r.targetId === data.targetId &&
            r.status === 'PENDING')
            .map(r => r.reporterId));
        const reportCount = distinctReporters.size;
        let autoHidden = false;
        if (reportCount >= exports.AUTO_HIDE_REPORT_THRESHOLD && post.moderationStatus !== 'REMOVED' && post.moderationStatus !== 'HIDDEN') {
            post.moderationStatus = 'HIDDEN';
            post.moderationReason = 'Automatically hidden pending moderator review after multiple resident reports';
            post.moderatedAt = nowIso;
            autoHidden = true;
            inMemoryModerationActions.unshift({
                id: `mod_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`,
                societyId: data.societyId,
                reportId: report.id,
                targetType,
                targetId: data.targetId,
                targetUserId: post.authorId,
                action: 'AUTO_HIDE_THRESHOLD',
                reason: post.moderationReason,
                moderatorId: 'system_threshold',
                createdAt: nowIso,
            });
        }
        return {
            success: true,
            report,
            autoHidden,
            reportCount,
        };
    }
    await ensureServicesAndCommunityTables();
    const [postRows] = await pool.query('SELECT id, society_id, author_id, moderation_status FROM lost_found_items WHERE id = ? AND society_id = ? LIMIT 1', [data.targetId, data.societyId]);
    if (!postRows || postRows.length === 0) {
        return {
            success: false,
            statusCode: 404,
            code: 'NOT_FOUND',
            message: 'Reported post was not found in your society.',
        };
    }
    const post = postRows[0];
    if (post.author_id === data.reporterUserId) {
        return {
            success: false,
            statusCode: 400,
            code: 'CANNOT_REPORT_OWN_CONTENT',
            message: 'You cannot report your own post.',
        };
    }
    const [dupRows] = await pool.query(`SELECT id FROM content_reports
     WHERE society_id = ? AND target_type = ? AND target_id = ? AND reporter_user_id = ? AND status = 'PENDING'
     LIMIT 1`, [data.societyId, targetType, data.targetId, data.reporterUserId]);
    if (dupRows && dupRows.length > 0) {
        return {
            success: false,
            statusCode: 409,
            code: 'DUPLICATE_REPORT',
            message: 'You have already reported this post. Our moderation team is reviewing it.',
        };
    }
    const reportId = `rep_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`;
    await pool.query(`INSERT INTO content_reports
      (id, society_id, target_type, target_id, reported_user_id, reporter_user_id, reason, details, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')`, [reportId, data.societyId, targetType, data.targetId, post.author_id, data.reporterUserId, normalizedReason, cleanDetails || null]);
    const [countRows] = await pool.query(`SELECT COUNT(DISTINCT reporter_user_id) AS cnt
     FROM content_reports
     WHERE society_id = ? AND target_type = ? AND target_id = ? AND status = 'PENDING'`, [data.societyId, targetType, data.targetId]);
    const reportCount = Number(countRows?.[0]?.cnt || 1);
    let autoHidden = false;
    if (reportCount >= exports.AUTO_HIDE_REPORT_THRESHOLD &&
        String(post.moderation_status || 'APPROVED').toUpperCase() === 'APPROVED') {
        const autoReason = 'Automatically hidden pending moderator review after multiple resident reports';
        await pool.query(`UPDATE lost_found_items
       SET moderation_status = 'HIDDEN', moderation_reason = ?, moderated_by = 'system_threshold', moderated_at = NOW(), updated_at = NOW()
       WHERE id = ? AND society_id = ? AND COALESCE(moderation_status, 'APPROVED') = 'APPROVED'`, [autoReason, data.targetId, data.societyId]);
        await pool.query(`INSERT INTO moderation_actions (id, society_id, report_id, target_type, target_id, target_user_id, action, reason, moderator_id)
       VALUES (?, ?, ?, ?, ?, ?, 'AUTO_HIDE_THRESHOLD', ?, 'system_threshold')`, [`mod_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`, data.societyId, reportId, targetType, data.targetId, post.author_id, autoReason]).catch(() => { });
        autoHidden = true;
    }
    // Notify society admins (best-effort)
    const [adminRows] = await pool.query(`SELECT id FROM users WHERE society_id = ? AND role = 'ADMIN' AND status = 'ACTIVE' AND deleted_at IS NULL`, [data.societyId]).catch(() => [[]]);
    for (const adm of adminRows || []) {
        await createNotification({
            id: `notif_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`,
            recipientId: adm.id,
            type: 'UGC_REPORT',
            title: 'Community Content Reported',
            message: `A Lost & Found post was reported for ${normalizedReason}. Please review in Community Moderation.`,
            relatedEntityId: reportId,
        }).catch(() => { });
    }
    return {
        success: true,
        report: {
            id: reportId,
            societyId: data.societyId,
            targetType,
            targetId: data.targetId,
            reportedUserId: post.author_id,
            reporterId: data.reporterUserId,
            reason: normalizedReason,
            details: cleanDetails,
            status: 'PENDING',
            createdAt: new Date().toISOString(),
        },
        autoHidden,
        reportCount,
    };
}
async function blockResidentUser(data) {
    if (data.blockerUserId === data.blockedUserId) {
        return {
            success: false,
            statusCode: 400,
            code: 'CANNOT_BLOCK_SELF',
            message: 'You cannot block your own account.',
        };
    }
    const cleanReason = data.reason ? String(data.reason).trim().slice(0, 255) : undefined;
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const existing = inMemoryBlockedUsers.some(b => b.societyId === data.societyId &&
            b.blockerId === data.blockerUserId &&
            b.blockedUserId === data.blockedUserId);
        if (!existing) {
            const nowIso = new Date().toISOString();
            const authorMeta = inMemoryLostFound.find(i => i.societyId === data.societyId && i.authorId === data.blockedUserId);
            inMemoryBlockedUsers.unshift({
                id: `blk_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`,
                societyId: data.societyId,
                blockerId: data.blockerUserId,
                blockedUserId: data.blockedUserId,
                reason: cleanReason,
                createdAt: nowIso,
                blockedUserName: authorMeta?.authorName || 'Neighbor',
                blockedUserFlat: authorMeta?.authorFlat || '',
            });
            inMemoryModerationActions.unshift({
                id: `mod_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`,
                societyId: data.societyId,
                targetType: 'USER',
                targetId: data.blockedUserId,
                targetUserId: data.blockedUserId,
                action: 'USER_BLOCKED',
                reason: cleanReason || 'Blocked by fellow resident',
                moderatorId: data.blockerUserId,
                createdAt: nowIso,
            });
        }
        return { success: true, alreadyBlocked: existing };
    }
    await ensureServicesAndCommunityTables();
    const [targetUsers] = await pool.query(`SELECT id, society_id FROM users WHERE id = ? AND society_id = ? AND deleted_at IS NULL LIMIT 1`, [data.blockedUserId, data.societyId]);
    if (!targetUsers || targetUsers.length === 0) {
        return {
            success: false,
            statusCode: 404,
            code: 'USER_NOT_FOUND',
            message: 'Target resident was not found in your society.',
        };
    }
    const [existingRows] = await pool.query(`SELECT id FROM blocked_users WHERE blocker_user_id = ? AND blocked_user_id = ? LIMIT 1`, [data.blockerUserId, data.blockedUserId]);
    const alreadyBlocked = Boolean(existingRows && existingRows.length > 0);
    if (!alreadyBlocked) {
        const blkId = `blk_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`;
        await pool.query(`INSERT IGNORE INTO blocked_users (id, society_id, blocker_user_id, blocked_user_id, reason)
       VALUES (?, ?, ?, ?, ?)`, [blkId, data.societyId, data.blockerUserId, data.blockedUserId, cleanReason || null]);
        await pool.query(`INSERT INTO moderation_actions (id, society_id, target_type, target_id, target_user_id, action, reason, moderator_id)
       VALUES (?, ?, 'USER', ?, ?, 'USER_BLOCKED', ?, ?)`, [`mod_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`, data.societyId, data.blockedUserId, data.blockedUserId, cleanReason || 'Blocked by resident in Community feed', data.blockerUserId]).catch(() => { });
        // Notify society admins so moderation team has visibility into abusive user blocks
        const [adminRows] = await pool.query(`SELECT id FROM users WHERE society_id = ? AND role = 'ADMIN' AND status = 'ACTIVE' AND deleted_at IS NULL`, [data.societyId]).catch(() => [[]]);
        for (const adm of adminRows || []) {
            await createNotification({
                id: `notif_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`,
                recipientId: adm.id,
                type: 'UGC_BLOCK',
                title: 'Resident Blocked a User',
                message: 'A resident blocked another member in the Community feed. Review Community Moderation if needed.',
                relatedEntityId: data.blockedUserId,
            }).catch(() => { });
        }
    }
    return { success: true, alreadyBlocked };
}
async function unblockResidentUser(data) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const idx = inMemoryBlockedUsers.findIndex(b => b.societyId === data.societyId &&
            b.blockerId === data.blockerUserId &&
            b.blockedUserId === data.blockedUserId);
        if (idx === -1)
            return false;
        inMemoryBlockedUsers.splice(idx, 1);
        return true;
    }
    await ensureServicesAndCommunityTables();
    const [res] = await pool.query(`DELETE FROM blocked_users WHERE society_id = ? AND blocker_user_id = ? AND blocked_user_id = ?`, [data.societyId, data.blockerUserId, data.blockedUserId]);
    return res.affectedRows > 0;
}
async function getBlockedUsersForResident(blockerUserId, societyId) {
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        return inMemoryBlockedUsers.filter(b => b.societyId === societyId && b.blockerId === blockerUserId);
    }
    await ensureServicesAndCommunityTables();
    const [rows] = await pool.query(`SELECT b.*, u.name AS blocked_user_name, f.flat_number AS blocked_user_flat
     FROM blocked_users b
     LEFT JOIN users u ON b.blocked_user_id = u.id
     LEFT JOIN flats f ON f.resident_id = b.blocked_user_id AND f.society_id = b.society_id
     WHERE b.society_id = ? AND b.blocker_user_id = ?
     ORDER BY b.created_at DESC`, [societyId, blockerUserId]);
    return (rows || []).map((r) => ({
        id: r.id,
        societyId: r.society_id,
        blockerId: r.blocker_user_id,
        blockedUserId: r.blocked_user_id,
        reason: r.reason || undefined,
        createdAt: r.created_at,
        blockedUserName: r.blocked_user_name || 'Resident',
        blockedUserFlat: r.blocked_user_flat || undefined,
    }));
}
async function getAdminContentReports(societyId, statusFilter) {
    const normalizedFilter = (statusFilter || '').trim().toUpperCase();
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        let list = inMemoryContentReports.filter(r => r.societyId === societyId);
        if (normalizedFilter && normalizedFilter !== 'ALL') {
            list = list.filter(r => r.status.toUpperCase() === normalizedFilter);
        }
        return list.map(r => {
            const post = inMemoryLostFound.find(p => p.id === r.targetId);
            return {
                ...r,
                postTitle: post?.title || 'Deleted Post',
                postDescription: post?.description || '',
                postType: post?.type || 'LOST',
                postImageUrl: post?.imageUrl || null,
                postModerationStatus: post?.moderationStatus || 'REMOVED',
                reportedUserName: post?.authorName || 'Resident',
                reportedUserFlat: post?.authorFlat || '',
                reportedUserStatus: suspendedInMemoryUserIds.has(r.reportedUserId) ? 'SUSPENDED' : 'ACTIVE',
                reporterName: r.reporterId,
            };
        });
    }
    await ensureServicesAndCommunityTables();
    let sql = `
    SELECT r.*,
           lf.title AS post_title,
           lf.description AS post_description,
           lf.type AS post_type,
           lf.image_url AS post_image_url,
           COALESCE(lf.moderation_status, 'APPROVED') AS post_moderation_status,
           ru.name AS reported_user_name,
           ru.status AS reported_user_status,
           COALESCE(rf.flat_number, lf.author_flat) AS reported_user_flat,
           rep.name AS reporter_name,
           repf.flat_number AS reporter_flat
    FROM content_reports r
    LEFT JOIN lost_found_items lf ON r.target_id = lf.id AND lf.society_id = r.society_id
    LEFT JOIN users ru ON r.reported_user_id = ru.id
    LEFT JOIN flats rf ON rf.resident_id = ru.id AND rf.society_id = r.society_id
    LEFT JOIN users rep ON r.reporter_user_id = rep.id
    LEFT JOIN flats repf ON repf.resident_id = rep.id AND repf.society_id = r.society_id
    WHERE r.society_id = ?
  `;
    const params = [societyId];
    if (normalizedFilter && normalizedFilter !== 'ALL') {
        sql += ' AND UPPER(r.status) = ?';
        params.push(normalizedFilter);
    }
    sql += ' ORDER BY CASE WHEN UPPER(r.status) = \'PENDING\' THEN 0 ELSE 1 END ASC, r.created_at DESC';
    const [rows] = await pool.query(sql, params);
    return (rows || []).map((r) => ({
        id: r.id,
        societyId: r.society_id,
        targetType: r.target_type,
        targetId: r.target_id,
        reportedUserId: r.reported_user_id,
        reporterId: r.reporter_user_id,
        reason: r.reason,
        details: r.details,
        status: r.status,
        resolutionNotes: r.resolution_notes,
        reviewedBy: r.reviewed_by,
        reviewedAt: r.reviewed_at,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        postTitle: r.post_title || 'Removed / Unavailable Post',
        postDescription: r.post_description || '',
        postType: r.post_type || 'LOST',
        postImageUrl: r.post_image_url || null,
        postModerationStatus: r.post_moderation_status || 'APPROVED',
        reportedUserName: r.reported_user_name || 'Resident',
        reportedUserFlat: r.reported_user_flat || '',
        reportedUserStatus: r.reported_user_status || 'ACTIVE',
        reporterName: r.reporter_name || 'Resident',
        reporterFlat: r.reporter_flat || '',
    }));
}
async function resolveContentReportByAdmin(data) {
    const action = String(data.action || '').trim().toUpperCase();
    if (!['DISMISS', 'REMOVE_CONTENT', 'SUSPEND_USER'].includes(action)) {
        return {
            success: false,
            statusCode: 400,
            code: 'INVALID_ACTION',
            message: 'Moderation action must be DISMISS, REMOVE_CONTENT, or SUSPEND_USER.',
        };
    }
    const cleanNotes = data.notes ? String(data.notes).trim().slice(0, 1000) : undefined;
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        const report = inMemoryContentReports.find(r => r.id === data.reportId && r.societyId === data.societyId);
        if (!report) {
            return { success: false, statusCode: 404, code: 'NOT_FOUND', message: 'Report not found' };
        }
        const nowIso = new Date().toISOString();
        const post = inMemoryLostFound.find(p => p.id === report.targetId && p.societyId === data.societyId);
        let suspendedUserId;
        if (action === 'DISMISS') {
            report.status = 'REVIEWED_DISMISSED';
            if (post && post.moderationStatus === 'HIDDEN') {
                post.moderationStatus = 'APPROVED';
                post.moderationReason = cleanNotes || 'Restored after moderator review';
            }
        }
        else if (action === 'REMOVE_CONTENT') {
            if (post) {
                post.moderationStatus = 'REMOVED';
                post.moderationReason = cleanNotes || `Removed due to ${report.reason}`;
                post.moderatedBy = data.adminId;
                post.moderatedAt = nowIso;
            }
            for (const r of inMemoryContentReports) {
                if (r.societyId === data.societyId && r.targetId === report.targetId && r.status === 'PENDING') {
                    r.status = 'CONTENT_REMOVED';
                    r.resolutionNotes = cleanNotes;
                    r.reviewedBy = data.adminId;
                    r.reviewedAt = nowIso;
                }
            }
        }
        else if (action === 'SUSPEND_USER') {
            if (post) {
                post.moderationStatus = 'REMOVED';
                post.moderationReason = cleanNotes || `Author suspended (${report.reason})`;
            }
            for (const p of inMemoryLostFound) {
                if (p.societyId === data.societyId && p.authorId === report.reportedUserId) {
                    p.moderationStatus = 'REMOVED';
                }
            }
            suspendedInMemoryUserIds.add(report.reportedUserId);
            suspendedUserId = report.reportedUserId;
            for (const r of inMemoryContentReports) {
                if (r.societyId === data.societyId && r.reportedUserId === report.reportedUserId && r.status === 'PENDING') {
                    r.status = 'USER_SUSPENDED';
                    r.resolutionNotes = cleanNotes;
                    r.reviewedBy = data.adminId;
                    r.reviewedAt = nowIso;
                }
            }
        }
        report.resolutionNotes = cleanNotes;
        report.reviewedBy = data.adminId;
        report.reviewedAt = nowIso;
        report.updatedAt = nowIso;
        inMemoryModerationActions.unshift({
            id: `mod_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`,
            societyId: data.societyId,
            reportId: report.id,
            targetType: report.targetType,
            targetId: report.targetId,
            targetUserId: report.reportedUserId,
            action,
            reason: cleanNotes || report.reason,
            moderatorId: data.adminId,
            createdAt: nowIso,
        });
        return { success: true, suspendedUserId };
    }
    await ensureServicesAndCommunityTables();
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const [repRows] = await conn.query(`SELECT * FROM content_reports WHERE id = ? AND society_id = ? LIMIT 1 FOR UPDATE`, [data.reportId, data.societyId]);
        if (!repRows || repRows.length === 0) {
            await conn.rollback();
            return { success: false, statusCode: 404, code: 'NOT_FOUND', message: 'Report not found' };
        }
        const report = repRows[0];
        let suspendedUserId;
        if (action === 'DISMISS') {
            await conn.query(`UPDATE content_reports
         SET status = 'REVIEWED_DISMISSED', resolution_notes = ?, reviewed_by = ?, reviewed_at = NOW(), updated_at = NOW()
         WHERE id = ? AND society_id = ?`, [cleanNotes || null, data.adminId, data.reportId, data.societyId]);
            await conn.query(`UPDATE lost_found_items
         SET moderation_status = 'APPROVED', moderation_reason = ?, moderated_by = ?, moderated_at = NOW(), updated_at = NOW()
         WHERE id = ? AND society_id = ? AND moderation_status = 'HIDDEN'`, [cleanNotes || 'Restored after moderator review', data.adminId, report.target_id, data.societyId]);
        }
        else if (action === 'REMOVE_CONTENT') {
            const remReason = cleanNotes || `Removed due to policy violation (${report.reason})`;
            await conn.query(`UPDATE lost_found_items
         SET moderation_status = 'REMOVED', moderation_reason = ?, moderated_by = ?, moderated_at = NOW(), updated_at = NOW()
         WHERE id = ? AND society_id = ?`, [remReason, data.adminId, report.target_id, data.societyId]);
            await conn.query(`UPDATE content_reports
         SET status = 'CONTENT_REMOVED', resolution_notes = ?, reviewed_by = ?, reviewed_at = NOW(), updated_at = NOW()
         WHERE society_id = ? AND target_id = ? AND status = 'PENDING'`, [cleanNotes || remReason, data.adminId, data.societyId, report.target_id]);
        }
        else if (action === 'SUSPEND_USER') {
            const suspReason = cleanNotes || `Account suspended due to repeated/severe policy violation (${report.reason})`;
            await conn.query(`UPDATE lost_found_items
         SET moderation_status = 'REMOVED', moderation_reason = ?, moderated_by = ?, moderated_at = NOW(), updated_at = NOW()
         WHERE author_id = ? AND society_id = ?`, [suspReason, data.adminId, report.reported_user_id, data.societyId]);
            await conn.query(`UPDATE users
         SET status = 'SUSPENDED', token_valid_after = NOW(), updated_at = NOW()
         WHERE id = ? AND society_id = ? AND UPPER(role) NOT IN ('ADMIN', 'SUPER_ADMIN')`, [report.reported_user_id, data.societyId]);
            await conn.query(`UPDATE content_reports
         SET status = 'USER_SUSPENDED', resolution_notes = ?, reviewed_by = ?, reviewed_at = NOW(), updated_at = NOW()
         WHERE society_id = ? AND reported_user_id = ? AND status = 'PENDING'`, [cleanNotes || suspReason, data.adminId, data.societyId, report.reported_user_id]);
            suspendedUserId = report.reported_user_id;
        }
        await conn.query(`INSERT INTO moderation_actions (id, society_id, report_id, target_type, target_id, target_user_id, action, reason, moderator_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
            `mod_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`,
            data.societyId,
            report.id,
            report.target_type,
            report.target_id,
            report.reported_user_id,
            action,
            cleanNotes || report.reason,
            data.adminId,
        ]);
        await conn.commit();
        if (action === 'REMOVE_CONTENT' || action === 'SUSPEND_USER') {
            await createNotification({
                id: `notif_${(0, uuid_1.v4)().replace(/-/g, '').slice(0, 16)}`,
                recipientId: report.reported_user_id,
                type: 'MODERATION_NOTICE',
                title: action === 'SUSPEND_USER' ? 'Account Suspended' : 'Community Post Removed',
                message: cleanNotes ||
                    'Your community content violated NexGate Community Guidelines and has been moderated.',
                relatedEntityId: report.target_id,
            }).catch(() => { });
        }
        return { success: true, suspendedUserId };
    }
    catch (err) {
        await conn.rollback();
        throw err;
    }
    finally {
        conn.release();
    }
}
async function getModerationActions(societyId, limit = 50) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
    const pool = await (0, mysql_1.getMysqlPool)();
    if (!pool) {
        return inMemoryModerationActions
            .filter(a => a.societyId === societyId)
            .slice(0, safeLimit);
    }
    await ensureServicesAndCommunityTables();
    const [rows] = await pool.query(`SELECT * FROM moderation_actions WHERE society_id = ? ORDER BY created_at DESC LIMIT ?`, [societyId, safeLimit]);
    return (rows || []).map((r) => ({
        id: r.id,
        societyId: r.society_id,
        reportId: r.report_id || undefined,
        targetType: r.target_type,
        targetId: r.target_id,
        targetUserId: r.target_user_id || undefined,
        action: r.action,
        reason: r.reason || undefined,
        moderatorId: r.moderator_id,
        createdAt: r.created_at,
    }));
}
