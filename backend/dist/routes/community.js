"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const upload_1 = require("../middleware/upload");
const photoStorageService_1 = require("../services/photoStorageService");
const db_1 = require("../database/db");
const router = (0, express_1.Router)();
// =============================================================
// A. LOST & FOUND MODULE
// =============================================================
// GET /api/resident/community/lost-found
router.get('/lost-found', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN', 'GUARD'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const { type, status, search } = req.query;
        const items = await (0, db_1.getLostFoundItems)(societyId, {
            type: type ? String(type) : undefined,
            status: status ? String(status) : undefined,
            search: search ? String(search) : undefined,
            viewerUserId: req.user.id,
            viewerRole: req.user.role,
            includeModerated: String(req.user.role).toUpperCase() === 'ADMIN',
        });
        return res.json({
            success: true,
            data: items,
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error fetching lost & found items:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to fetch lost & found posts' },
        });
    }
});
// GET /api/resident/community/lost-found/:id
router.get('/lost-found/:id', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN', 'GUARD'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const { id } = req.params;
        const item = await (0, db_1.getLostFoundItemById)(id, societyId, {
            viewerUserId: req.user.id,
            viewerRole: req.user.role,
        });
        if (!item) {
            return res.status(404).json({
                success: false,
                error: { code: 'NOT_FOUND', message: 'Item post not found' },
            });
        }
        return res.json({
            success: true,
            data: item,
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error fetching item detail:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to fetch item detail' },
        });
    }
});
// POST /api/resident/community/lost-found (Create item with optional photo upload)
router.post('/lost-found', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN', 'GUARD'), upload_1.uploadVisitorPhoto.single('image'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const authorId = req.user.id;
        const authorName = req.user.name || 'Resident';
        const authorPhone = req.user.mobile;
        // Resolve author flat
        let authorFlat = 'Flat Member';
        try {
            const flat = await (0, db_1.findFlatByResidentId)(authorId);
            if (flat) {
                authorFlat = `Flat ${flat.wing ? flat.wing + '-' : ''}${flat.flatNumber}`;
            }
        }
        catch (_) { }
        const { type, title, description, category, location, incidentDate, imageUrl: rawImageUrl } = req.body;
        if (!type || !['LOST', 'FOUND'].includes(String(type).toUpperCase())) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'Type must be either LOST or FOUND' },
            });
        }
        if (!title || !title.trim()) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'Item title is required' },
            });
        }
        if (!description || !description.trim()) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'Detailed description is required' },
            });
        }
        if (!category || !category.trim()) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'Category is required' },
            });
        }
        if (!location || !location.trim()) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'Location is required' },
            });
        }
        const moderationCheck = (0, db_1.validateUgcText)({
            title: String(title),
            description: String(description),
            location: String(location),
        });
        if (!moderationCheck.ok) {
            return res.status(400).json({
                success: false,
                error: {
                    code: moderationCheck.code || 'CONTENT_POLICY_VIOLATION',
                    message: moderationCheck.message || 'Post violates community content guidelines',
                },
            });
        }
        let imageUrl = rawImageUrl ? String(rawImageUrl).trim() : undefined;
        // Handle file upload if present
        if (req.file) {
            if (!(0, upload_1.isValidImageBuffer)(req.file.buffer)) {
                return res.status(400).json({
                    success: false,
                    error: { code: 'INVALID_IMAGE', message: 'Uploaded file is not a valid image' },
                });
            }
            const uploaded = await (0, photoStorageService_1.uploadVisitorPhoto)(req.file.buffer, req.file.originalname, req.file.mimetype);
            imageUrl = uploaded.photoUrl;
        }
        const item = await (0, db_1.createLostFoundItem)({
            societyId,
            authorId,
            authorName,
            authorFlat,
            authorPhone,
            type: String(type).toUpperCase(),
            title: title.trim(),
            description: description.trim(),
            category: category.trim(),
            location: location.trim(),
            incidentDate,
            imageUrl,
        });
        return res.status(201).json({
            success: true,
            message: 'Post created successfully',
            data: item,
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error creating lost & found item:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to create post' },
        });
    }
});
// PATCH /api/resident/community/lost-found/:id/status (Mark as RESOLVED or CLOSED)
router.patch('/lost-found/:id/status', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const authorId = req.user.id;
        const isAdmin = req.user.role === 'ADMIN';
        const { id } = req.params;
        const { status } = req.body;
        if (!status || !['ACTIVE', 'RESOLVED', 'CLOSED'].includes(String(status).toUpperCase())) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'Status must be ACTIVE, RESOLVED, or CLOSED' },
            });
        }
        const updated = await (0, db_1.updateLostFoundStatus)(id, societyId, authorId, String(status).toUpperCase(), isAdmin);
        if (!updated) {
            return res.status(403).json({
                success: false,
                error: { code: 'UNAUTHORIZED', message: 'You are not authorized to update this post' },
            });
        }
        return res.json({
            success: true,
            message: `Post status updated to ${status}`,
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error updating item status:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to update post status' },
        });
    }
});
// DELETE /api/resident/community/lost-found/:id
router.delete('/lost-found/:id', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const authorId = req.user.id;
        const isAdmin = req.user.role === 'ADMIN';
        const { id } = req.params;
        const deleted = await (0, db_1.deleteLostFoundItem)(id, societyId, authorId, isAdmin);
        if (!deleted) {
            return res.status(403).json({
                success: false,
                error: { code: 'UNAUTHORIZED', message: 'You are not authorized to delete this post' },
            });
        }
        return res.json({
            success: true,
            message: 'Post deleted successfully',
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error deleting post:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to delete post' },
        });
    }
});
// =============================================================
// B. EVENTS MODULE
// =============================================================
// GET /api/resident/community/events (upcoming | past | all)
router.get('/events', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN', 'GUARD'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const userId = req.user?.id;
        const { filter } = req.query;
        const events = await (0, db_1.getSocietyEvents)(societyId, filter || 'upcoming', userId);
        return res.json({
            success: true,
            data: events,
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error fetching events:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to fetch events' },
        });
    }
});
// GET /api/resident/community/events/:id
router.get('/events/:id', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN', 'GUARD'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const userId = req.user?.id;
        const { id } = req.params;
        const event = await (0, db_1.getSocietyEventById)(id, societyId, userId);
        if (!event) {
            return res.status(404).json({
                success: false,
                error: { code: 'NOT_FOUND', message: 'Event not found' },
            });
        }
        return res.json({
            success: true,
            data: event,
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error fetching event detail:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to fetch event detail' },
        });
    }
});
// POST /api/resident/community/events/:id/register (Register / RSVP)
router.post('/events/:id/register', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const userId = req.user.id;
        const userName = req.user.name || 'Resident';
        const userPhone = req.user.mobile;
        const { id: eventId } = req.params;
        const guestCount = Math.max(1, parseInt(req.body.guestCount || '1', 10));
        let userFlat = 'Resident Flat';
        try {
            const flat = await (0, db_1.findFlatByResidentId)(userId);
            if (flat) {
                userFlat = `Flat ${flat.wing ? flat.wing + '-' : ''}${flat.flatNumber}`;
            }
        }
        catch (_) { }
        const result = await (0, db_1.registerForEvent)(eventId, {
            id: userId,
            name: userName,
            flat: userFlat,
            phone: userPhone,
            societyId,
        }, guestCount);
        if (!result.success) {
            return res.status(400).json({
                success: false,
                error: { code: 'REGISTRATION_FAILED', message: result.error || 'Failed to register for event' },
            });
        }
        return res.status(201).json({
            success: true,
            message: 'Successfully registered for event',
            data: result.registration,
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error registering for event:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to register for event' },
        });
    }
});
// POST /api/resident/community/events/:id/cancel (Cancel registration)
router.post('/events/:id/cancel', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'ADMIN'), async (req, res) => {
    try {
        const userId = req.user.id;
        const { id: eventId } = req.params;
        const cancelled = await (0, db_1.cancelEventRegistration)(eventId, userId);
        if (!cancelled) {
            return res.status(400).json({
                success: false,
                error: { code: 'CANCEL_FAILED', message: 'No active registration found to cancel' },
            });
        }
        return res.json({
            success: true,
            message: 'Registration cancelled successfully',
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error cancelling registration:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to cancel registration' },
        });
    }
});
// POST /api/resident/community/events (Admin creation)
router.post('/events', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('ADMIN'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const createdBy = req.user.id;
        const { title, description, category, eventDate, endDate, timeStr, venue, organizer, coverImage, capacity } = req.body;
        if (!title || !title.trim()) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'Event title is required' },
            });
        }
        if (!eventDate) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'Event date is required' },
            });
        }
        if (!venue || !venue.trim()) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'Event venue is required' },
            });
        }
        const event = await (0, db_1.createSocietyEvent)({
            societyId,
            createdBy,
            title: title.trim(),
            description: description ? description.trim() : '',
            category: category ? category.trim() : 'Celebration',
            eventDate,
            endDate,
            timeStr: timeStr ? timeStr.trim() : '10:00 AM',
            venue: venue.trim(),
            organizer: organizer ? organizer.trim() : 'Society Committee',
            coverImage,
            capacity: capacity ? parseInt(capacity, 10) : 0,
        });
        return res.status(201).json({
            success: true,
            message: 'Event created successfully',
            data: event,
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error creating event:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to create event' },
        });
    }
});
// DELETE /api/resident/community/events/:id (Admin delete event)
router.delete('/events/:id', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('ADMIN'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const { id } = req.params;
        const deleted = await (0, db_1.deleteSocietyEvent)(id, societyId);
        if (!deleted) {
            return res.status(404).json({
                success: false,
                error: { code: 'NOT_FOUND', message: 'Event not found' },
            });
        }
        return res.json({
            success: true,
            message: 'Event deleted successfully',
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error deleting event:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to delete event' },
        });
    }
});
// =============================================================
// COMMUNITY UGC MODERATION & USER BLOCKING (GUIDELINE 1.2)
// =============================================================
// POST /api/community/reports (or /api/resident/community/reports)
router.post('/reports', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'GUARD', 'ADMIN'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const { targetType, targetId, reason, details } = req.body;
        if (!targetId || !String(targetId).trim()) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'targetId is required' },
            });
        }
        const result = await (0, db_1.createContentReport)({
            societyId,
            targetType: (targetType || 'LOST_FOUND'),
            targetId: String(targetId).trim(),
            reporterUserId: req.user.id,
            reason: String(reason || ''),
            details: details ? String(details) : undefined,
        });
        if (!result.success) {
            return res.status(result.statusCode || 400).json({
                success: false,
                error: { code: result.code || 'REPORT_ERROR', message: result.message || 'Unable to submit report' },
            });
        }
        return res.status(201).json({
            success: true,
            message: 'Report submitted for moderator review. Thank you for helping keep your community safe.',
            data: {
                reportId: result.report?.id,
                autoHidden: Boolean(result.autoHidden),
                reportCount: result.reportCount,
            },
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error submitting content report:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to submit content report' },
        });
    }
});
// POST /api/community/users/:targetUserId/block
router.post('/users/:targetUserId/block', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'GUARD', 'ADMIN'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const targetUserId = String(req.params.targetUserId || '').trim();
        if (!targetUserId) {
            return res.status(400).json({
                success: false,
                error: { code: 'INVALID_INPUT', message: 'Target user ID is required' },
            });
        }
        const result = await (0, db_1.blockResidentUser)({
            societyId,
            blockerUserId: req.user.id,
            blockedUserId: targetUserId,
            reason: req.body?.reason ? String(req.body.reason) : undefined,
        });
        if (!result.success) {
            return res.status(result.statusCode || 400).json({
                success: false,
                error: { code: result.code || 'BLOCK_ERROR', message: result.message || 'Unable to block user' },
            });
        }
        return res.status(201).json({
            success: true,
            message: 'User blocked. Their community posts have been removed from your feed and our moderation team has been notified.',
            data: {
                blockedUserId: targetUserId,
                alreadyBlocked: Boolean(result.alreadyBlocked),
            },
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error blocking user:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to block user' },
        });
    }
});
// DELETE /api/community/users/:targetUserId/block
router.delete('/users/:targetUserId/block', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'GUARD', 'ADMIN'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const targetUserId = String(req.params.targetUserId || '').trim();
        const unblocked = await (0, db_1.unblockResidentUser)({
            societyId,
            blockerUserId: req.user.id,
            blockedUserId: targetUserId,
        });
        return res.json({
            success: true,
            message: unblocked ? 'User unblocked' : 'User was not blocked',
            data: { unblocked, targetUserId },
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error unblocking user:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to unblock user' },
        });
    }
});
// GET /api/community/blocked-users
router.get('/blocked-users', auth_1.authenticateToken, (0, auth_1.authorizeRoles)('RESIDENT', 'GUARD', 'ADMIN'), async (req, res) => {
    try {
        const societyId = (0, auth_1.requireSocietyId)(req, res);
        if (!societyId)
            return;
        const list = await (0, db_1.getBlockedUsersForResident)(req.user.id, societyId);
        return res.json({
            success: true,
            data: list,
        });
    }
    catch (error) {
        console.error('[COMMUNITY API] Error fetching blocked users:', error);
        return res.status(500).json({
            success: false,
            error: { code: 'SERVER_ERROR', message: 'Failed to fetch blocked users' },
        });
    }
});
exports.default = router;
