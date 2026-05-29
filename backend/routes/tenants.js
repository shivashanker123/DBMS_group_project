// File Path: rpms/backend/routes/tenants.js

const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

// Protect all routes - Authentication check
router.use(verifyToken);

/**
 * @route   GET /api/tenants/my-lease
 * @desc    Get current tenant's active lease details
 * @access  Private (Tenant only)
 */
router.get('/my-lease', async (req, res, next) => {
    const userId = req.user.user_id;
    if (req.user.role !== 'tenant') {
        return res.status(403).json({
            success: false,
            message: 'Access Denied: Only tenants can access this endpoint.'
        });
    }

    try {
        const [lease] = await db.query(
            `SELECT t.tenant_id, t.phone, t.lease_start, t.lease_end,
                    p.property_id, p.title AS property_title, p.address, p.city, p.rent_amount, p.num_rooms, p.description,
                    u.name AS owner_name, u.email AS owner_email
             FROM Tenants t
             JOIN Properties p ON t.property_id = p.property_id
             JOIN Users u ON p.owner_id = u.user_id
             WHERE t.user_id = ?`,
            [userId]
        );

        if (lease.length === 0) {
            return res.json({
                success: true,
                data: null,
                message: 'No active lease found.'
            });
        }

        return res.json({
            success: true,
            data: lease[0]
        });
    } catch (error) {
        next(error);
    }
});

// Restrict all subsequent routes in this file to Owners only
router.use(authorizeRoles('owner'));

/**
 * @route   GET /api/tenants
 * @desc    Get all tenants occupying properties owned by the authenticated owner
 * @access  Private (Owner only)
 */
router.get('/', async (req, res, next) => {
    const ownerId = req.user.user_id;

    try {
        // SQL query joins Tenants, Users (tenant profile), and Properties (to verify ownership)
        const [tenants] = await db.query(
            `SELECT t.tenant_id, t.phone, t.lease_start, t.lease_end, 
                    u.user_id, u.name AS tenant_name, u.email AS tenant_email, 
                    p.property_id, p.title AS property_title, p.rent_amount
             FROM Tenants t
             JOIN Users u ON t.user_id = u.user_id
             JOIN Properties p ON t.property_id = p.property_id
             WHERE p.owner_id = ?
             ORDER BY t.tenant_id DESC`,
            [ownerId]
        );

        return res.json({
            success: true,
            data: tenants
        });
    } catch (error) {
        next(error);
    }
});

/**
 * @route   POST /api/tenants
 * @desc    Assign an existing tenant user to an owner's property (Create a lease)
 * @access  Private (Owner only)
 */
router.post('/', async (req, res, next) => {
    const ownerId = req.user.user_id;
    const { email, property_id, phone, lease_start, lease_end } = req.body;

    // Validation
    if (!email || !property_id || !phone || !lease_start || !lease_end) {
        return res.status(400).json({
            success: false,
            message: 'All fields (email, property_id, phone, lease_start, lease_end) are required.'
        });
    }

    try {
        // 1. Verify property belongs to the logged-in owner
        const [properties] = await db.query(
            'SELECT property_id FROM Properties WHERE property_id = ? AND owner_id = ?',
            [property_id, ownerId]
        );

        if (properties.length === 0) {
            return res.status(403).json({
                success: false,
                message: 'Access denied: Property not found or does not belong to you.'
            });
        }

        // 2. Find user by email and verify role is 'tenant'
        const [users] = await db.query(
            'SELECT user_id, role FROM Users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User with this email not found. Tenant must register first.'
            });
        }

        const tenantUser = users[0];
        if (tenantUser.role !== 'tenant') {
            return res.status(400).json({
                success: false,
                message: 'This user is registered as an owner and cannot be assigned as a tenant.'
            });
        }

        // 3. Check if user is already leased to any property
        const [existingLease] = await db.query(
            'SELECT tenant_id FROM Tenants WHERE user_id = ?',
            [tenantUser.user_id]
        );

        if (existingLease.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'This tenant is already assigned to a property. Remove active lease first.'
            });
        }

        // 4. Create Tenant lease (parameterized insertion)
        const [result] = await db.query(
            `INSERT INTO Tenants (user_id, property_id, phone, lease_start, lease_end) 
             VALUES (?, ?, ?, ?, ?)`,
            [tenantUser.user_id, property_id, phone, lease_start, lease_end]
        );

        return res.status(201).json({
            success: true,
            message: 'Tenant assigned to property successfully.',
            data: {
                tenant_id: result.insertId,
                user_id: tenantUser.user_id,
                property_id,
                phone,
                lease_start,
                lease_end
            }
        });
    } catch (error) {
        next(error);
    }
});

/**
 * @route   DELETE /api/tenants/:id
 * @desc    Remove a tenant lease (Delete tenant record)
 * @access  Private (Owner only)
 */
router.delete('/:id', async (req, res, next) => {
    const ownerId = req.user.user_id;
    const tenantId = req.params.id;

    try {
        // 1. Verify tenant belongs to a property owned by the logged-in owner
        const [tenants] = await db.query(
            `SELECT t.tenant_id 
             FROM Tenants t
             JOIN Properties p ON t.property_id = p.property_id
             WHERE t.tenant_id = ? AND p.owner_id = ?`,
            [tenantId, ownerId]
        );

        if (tenants.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Tenant lease not found or you are not authorized to remove this tenant.'
            });
        }

        // 2. Delete the lease
        await db.query('DELETE FROM Tenants WHERE tenant_id = ?', [tenantId]);

        return res.json({
            success: true,
            message: 'Tenant lease removed successfully.'
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
