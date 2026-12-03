"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleResidentAccountDeletion = handleResidentAccountDeletion;
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const db_1 = require("../database/db");
const router = (0, express_1.Router)();
// Helper to find resident's flat_id
async function getResidentFlatId(residentId, societyId) {
    try {
        const flat = await (0, db_1.findFlatByResidentId)(residentId);
        return flat ? flat.id : null;
    }
    catch (err) {
        return null;
    }
}
// =============================================================
// FAMILY MEMBERS ENDPOINTS
// =============================================================
// GET /api/resident/family-members
router.get('/family-members', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN'), async (req, res) => {
    try {
        const residentId = req.user.id;
        const societyId = req.user.societyId || '';
        const members = await (0, db_1.findFamilyMembersByResident)(residentId, societyId);
        return res.json({
            success: true,
            data: members,
        });
    }
    catch (error) {
        console.error('Error fetching family members:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to fetch family members' },
        });
    }
});
// POST /api/resident/family-members
router.post('/family-members', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN'), async (req, res) => {
    try {
        const residentId = req.user.id;
        const societyId = req.user.societyId || '';
        const { name, relationship, phone } = req.body;
        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'Name is required' },
            });
        }
        if (!relationship || !relationship.trim()) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'Relationship is required' },
            });
        }
        const flatId = await getResidentFlatId(residentId, societyId);
        const member = await (0, db_1.createFamilyMember)({
            societyId,
            residentId,
            flatId: flatId || undefined,
            name: name.trim(),
            relationship: relationship.trim().toLowerCase(),
            phone: phone ? phone.trim() : undefined,
        });
        return res.status(201).json({
            success: true,
            message: 'Family member added successfully',
            data: member,
        });
    }
    catch (error) {
        console.error('Error adding family member:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: error.message || 'Failed to add family member' },
        });
    }
});
// DELETE /api/resident/family-members/:id
router.delete('/family-members/:id', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN'), async (req, res) => {
    try {
        const residentId = req.user.id;
        const { id } = req.params;
        const ok = await (0, db_1.deleteFamilyMember)(id, residentId);
        if (!ok) {
            return res.status(404).json({
                success: false,
                error: { code: 'NOT_FOUND', message: 'Family member not found' },
            });
        }
        return res.json({
            success: true,
            message: 'Family member removed successfully',
        });
    }
    catch (error) {
        console.error('Error deleting family member:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to delete family member' },
        });
    }
});
// =============================================================
// VEHICLES ENDPOINTS
// =============================================================
// GET /api/resident/vehicles
router.get('/vehicles', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN'), async (req, res) => {
    try {
        const residentId = req.user.id;
        const societyId = req.user.societyId || '';
        const vehicles = await (0, db_1.findVehiclesByResident)(residentId, societyId);
        return res.json({
            success: true,
            data: vehicles,
        });
    }
    catch (error) {
        console.error('Error fetching vehicles:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to fetch vehicles' },
        });
    }
});
// POST /api/resident/vehicles
router.post('/vehicles', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN'), async (req, res) => {
    try {
        const residentId = req.user.id;
        const societyId = req.user.societyId || '';
        const { number, type, brand, model, color } = req.body;
        if (!number || !number.trim()) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'Vehicle number is required' },
            });
        }
        const flatId = await getResidentFlatId(residentId, societyId);
        const vehicle = await (0, db_1.createVehicle)({
            societyId,
            residentId,
            flatId: flatId || undefined,
            vehicleNumber: number.trim().toUpperCase(),
            type: type ? type.trim().toLowerCase() : 'car',
            brand: brand ? brand.trim() : '',
            model: model ? model.trim() : '',
            color: color ? color.trim() : '#000000',
        });
        return res.status(201).json({
            success: true,
            message: 'Vehicle registered successfully',
            data: vehicle,
        });
    }
    catch (error) {
        console.error('Error adding vehicle:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: error.message || 'Failed to register vehicle' },
        });
    }
});
// DELETE /api/resident/vehicles/:id
router.delete('/vehicles/:id', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN'), async (req, res) => {
    try {
        const residentId = req.user.id;
        const { id } = req.params;
        const ok = await (0, db_1.deleteVehicle)(id, residentId);
        if (!ok) {
            return res.status(404).json({
                success: false,
                error: { code: 'NOT_FOUND', message: 'Vehicle record not found' },
            });
        }
        return res.json({
            success: true,
            message: 'Vehicle removed successfully',
        });
    }
    catch (error) {
        console.error('Error deleting vehicle:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to delete vehicle' },
        });
    }
});
// =============================================================
// IN-APP ACCOUNT DELETION (Apple 5.1.1(v) & Google Play Compliance)
// =============================================================
// Shared handler used by DELETE /api/resident/account and DELETE /api/auth/account
async function handleResidentAccountDeletion(req, res) {
    try {
        const residentId = req.user.id;
        const societyId = req.user.societyId || undefined;
        if (req.body && req.body.confirmation !== undefined) {
            const confirm = String(req.body.confirmation).trim().toUpperCase();
            if (confirm !== 'DELETE') {
                return res.status(400).json({
                    success: false,
                    error: { code: 'CONFIRMATION_REQUIRED', message: 'Please confirm permanent deletion by typing DELETE.' },
                });
            }
        }
        console.log(`[Account Deletion] In-app request initiated by authenticated resident: ${residentId}`);
        const result = await (0, db_1.deleteResidentAccount)(residentId, societyId);
        if (!result.deleted) {
            const status = result.code === 'FORBIDDEN' || result.code === 'ROLE_RESTRICTED' ? 403 : 404;
            return res.status(status).json({
                success: false,
                error: {
                    code: result.code || 'USER_NOT_FOUND',
                    message: result.message || 'Resident account could not be found or was already deleted',
                },
            });
        }
        console.log(`[Account Deletion] Successfully deleted resident ${residentId}, cleaned PII, and preserved anonymized ledger.`);
        return res.json({
            success: true,
            message: 'Your account and associated personal data have been permanently deleted.',
        });
    }
    catch (error) {
        console.error('Error processing in-app account deletion:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to delete account. Please try again or contact administration.' },
        });
    }
}
// DELETE /api/resident/account
router.delete('/account', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT'), handleResidentAccountDeletion);
// GET /api/resident/maintenance/info
// Fetches society UPI payment details & dynamic UPI deep link for in-app integration
router.get('/maintenance/info', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT'), async (req, res) => {
    try {
        const residentId = req.user.id;
        const societyId = req.user.societyId || '';
        const society = societyId ? await (0, db_1.findSocietyById)(societyId) : null;
        if (!society) {
            return res.status(404).json({ success: false, error: { code: 'SOCIETY_NOT_FOUND', message: 'Society not found' } });
        }
        const flat = await (0, db_1.findFlatByResidentId)(residentId);
        const flatNumber = flat?.flatNumber || req.user?.flatNumber || '';
        const amount = society.maintenanceAmount || 0;
        const upiId = society.upiId || '';
        // Format standard UPI payment URI for native app integration (GPay, PhonePe, Paytm, etc.)
        let upiPaymentUri = '';
        if (upiId) {
            const note = `Maintenance-${flatNumber ? flatNumber : 'Flat'}`;
            upiPaymentUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(society.name)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
        }
        return res.json({
            success: true,
            data: {
                societyName: society.name,
                flatNumber,
                upiId,
                maintenanceAmount: amount,
                maintenanceDueDay: society.maintenanceDueDay || 5,
                upiPaymentUri,
            },
        });
    }
    catch (error) {
        console.error('Error fetching maintenance info for resident:', error);
        return res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'Failed to fetch maintenance details' } });
    }
});
exports.default = router;
