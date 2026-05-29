// File Path: rpms/backend/routes/maintenance.js

const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken } = require('../middleware/authMiddleware');

// Protect all routes in this file
router.use(verifyToken);

/**
 * @route   GET /api/maintenance
 * @desc    Get maintenance requests (Owners see all requests for their properties; Tenants see their own submitted requests)
 * @access  Private (Owner and Tenant)
 */
router.get('/', async (req, res, next) => {
    const userId = req.user.user_id;
    const role = req.user.role;

    try {
        if (role === 'owner') {
            // Owner view: Fetch requests for all properties owned by this user
            const [requests] = await db.query(
                `SELECT mr.request_id, mr.description, mr.status, mr.submitted_at,
                        u.name AS tenant_name, p.title AS property_title, p.property_id
                 FROM MaintenanceRequests mr
                 JOIN Tenants t ON mr.tenant_id = t.tenant_id
                 JOIN Users u ON t.user_id = u.user_id
                 JOIN Properties p ON mr.property_id = p.property_id
                 WHERE p.owner_id = ?
                 ORDER BY mr.submitted_at DESC`,
                [userId]
            );
            return res.json({ success: true, data: requests });
        } else {
            // Tenant view: Fetch requests submitted by this tenant
            const [requests] = await db.query(
                `SELECT mr.request_id, mr.description, mr.status, mr.submitted_at,
                        p.title AS property_title
                 FROM MaintenanceRequests mr
                 JOIN Tenants t ON mr.tenant_id = t.tenant_id
                 JOIN Properties p ON mr.property_id = p.property_id
                 WHERE t.user_id = ?
                 ORDER BY mr.submitted_at DESC`,
                [userId]
            );
            return res.json({ success: true, data: requests });
        }
    } catch (error) {
        next(error);
    }
});

/**
 * @route   POST /api/maintenance
 * @desc    Submit a new maintenance request (Tenant only)
 * @access  Private (Tenant only)
 */
router.post('/', async (req, res, next) => {
    const userId = req.user.user_id;
    const role = req.user.role;
    const { description } = req.body;

    if (role !== 'tenant') {
        return res.status(403).json({
            success: false,
            message: 'Access denied: Only tenants can submit maintenance requests.'
        });
    }

    if (!description) {
        return res.status(400).json({
            success: false,
            message: 'Description is required.'
        });
    }

    try {
        // Find the active lease/tenant details for the logged-in user
        const [tenants] = await db.query(
            'SELECT tenant_id, property_id FROM Tenants WHERE user_id = ?',
            [userId]
        );

        if (tenants.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No active lease found. You must be assigned to a property before raising maintenance requests.'
            });
        }

        const { tenant_id, property_id } = tenants[0];

        // Insert request
        await db.query(
            `INSERT INTO MaintenanceRequests (tenant_id, property_id, description, status) 
             VALUES (?, ?, ?, 'Pending')`,
            [tenant_id, property_id, description]
        );

        return res.status(201).json({
            success: true,
            message: 'Maintenance request submitted successfully.'
        });
    } catch (error) {
        next(error);
    }
});

/**
 * @route   PUT /api/maintenance/:id
 * @desc    Update maintenance request status (e.g. In Progress, Resolved)
 * @access  Private (Owner and Tenant)
 */
router.put('/:id', async (req, res, next) => {
    const userId = req.user.user_id;
    const role = req.user.role;
    const requestId = req.params.id;
    const { status } = req.body;

    const allowedStatuses = ['Pending', 'In Progress', 'Resolved'];
    if (!status || !allowedStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: `Valid status (${allowedStatuses.join(', ')}) is required.`
        });
    }

    try {
        let authorized = false;

        if (role === 'owner') {
            // Verify that the request is for a property owned by this owner
            const [requestCheck] = await db.query(
                `SELECT mr.request_id 
                 FROM MaintenanceRequests mr 
                 JOIN Properties p ON mr.property_id = p.property_id 
                 WHERE mr.request_id = ? AND p.owner_id = ?`,
                [requestId, userId]
            );
            if (requestCheck.length > 0) {
                authorized = true;
            }
        } else {
            // Tenant: Can only update if they submitted the request
            const [requestCheck] = await db.query(
                `SELECT mr.request_id 
                 FROM MaintenanceRequests mr 
                 JOIN Tenants t ON mr.tenant_id = t.tenant_id 
                 WHERE mr.request_id = ? AND t.user_id = ?`,
                [requestId, userId]
            );
            if (requestCheck.length > 0) {
                authorized = true;
            }
        }

        if (!authorized) {
            return res.status(404).json({
                success: false,
                message: 'Maintenance request not found or you are not authorized to update it.'
            });
        }

        // Update request status
        await db.query(
            'UPDATE MaintenanceRequests SET status = ? WHERE request_id = ?',
            [status, requestId]
        );

        return res.json({
            success: true,
            message: `Maintenance request status updated to ${status} successfully.`
        });

    } catch (error) {
        next(error);
    }
});

module.exports = router;
