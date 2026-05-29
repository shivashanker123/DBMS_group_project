// File Path: rpms/backend/routes/payments.js

const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken } = require('../middleware/authMiddleware');

// Protect all routes in this file
router.use(verifyToken);

/**
 * @route   GET /api/payments
 * @desc    Get payments (Owners see all payments for their tenants; Tenants see their own payment history)
 * @access  Private (Owner and Tenant)
 */
router.get('/', async (req, res, next) => {
    const userId = req.user.user_id;
    const role = req.user.role;

    try {
        if (role === 'owner') {
            // Owner: retrieve payments for all properties they own
            const [payments] = await db.query(
                `SELECT pay.payment_id, pay.amount, pay.payment_date, pay.status,
                        t.tenant_id, u.name AS tenant_name, p.title AS property_title
                 FROM Payments pay
                 JOIN Tenants t ON pay.tenant_id = t.tenant_id
                 JOIN Users u ON t.user_id = u.user_id
                 JOIN Properties p ON t.property_id = p.property_id
                 WHERE p.owner_id = ?
                 ORDER BY pay.payment_date DESC`,
                [userId]
            );
            return res.json({ success: true, data: payments });
        } else {
            // Tenant: retrieve payments associated with their specific lease
            const [payments] = await db.query(
                `SELECT pay.payment_id, pay.amount, pay.payment_date, pay.status,
                        p.title AS property_title
                 FROM Payments pay
                 JOIN Tenants t ON pay.tenant_id = t.tenant_id
                 JOIN Properties p ON t.property_id = p.property_id
                 WHERE t.user_id = ?
                 ORDER BY pay.payment_date DESC`,
                [userId]
            );
            return res.json({ success: true, data: payments });
        }
    } catch (error) {
        next(error);
    }
});

/**
 * @route   POST /api/payments
 * @desc    Record a new rent payment (Uses the RecordRentPayment stored procedure)
 * @access  Private (Owner and Tenant)
 */
router.post('/', async (req, res, next) => {
    const userId = req.user.user_id;
    const role = req.user.role;
    const { tenant_id, amount, payment_date, status } = req.body;

    // Validation
    if (amount === undefined || !payment_date) {
        return res.status(400).json({
            success: false,
            message: 'Fields (amount, payment_date) are required.'
        });
    }

    try {
        let targetTenantId = tenant_id;

        if (role === 'tenant') {
            // A tenant can only record payments for themselves. Look up their tenant_id.
            const [tenants] = await db.query(
                'SELECT tenant_id FROM Tenants WHERE user_id = ?',
                [userId]
            );

            if (tenants.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'No active lease found. You cannot log a payment.'
                });
            }
            targetTenantId = tenants[0].tenant_id;
        } else {
            // Owner: Validate that the tenant_id provided belongs to a property they own
            if (!tenant_id) {
                return res.status(400).json({
                    success: false,
                    message: 'Tenant ID is required for owner to record payment.'
                });
            }

            const [tenantCheck] = await db.query(
                `SELECT t.tenant_id 
                 FROM Tenants t 
                 JOIN Properties p ON t.property_id = p.property_id 
                 WHERE t.tenant_id = ? AND p.owner_id = ?`,
                [tenant_id, userId]
            );

            if (tenantCheck.length === 0) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied: Tenant is not leased to any of your properties.'
                });
            }
        }

        // Call the database Stored Procedure
        // CALL RecordRentPayment(tenant_id, amount, payment_date, status)
        // This is safe and uses parameterized syntax.
        const paymentStatus = status || 'Pending';
        
        await db.query(
            'CALL RecordRentPayment(?, ?, ?, ?)',
            [targetTenantId, amount, payment_date, paymentStatus]
        );

        return res.status(201).json({
            success: true,
            message: 'Payment recorded successfully via database stored procedure.'
        });

    } catch (error) {
        // Handle trigger errors (e.g. amount <= 0 which sets SQLSTATE '45000')
        if (error.sqlState === '45000') {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }
        next(error);
    }
});

/**
 * @route   PUT /api/payments/:id
 * @desc    Update payment status (e.g. Paid, Pending)
 * @access  Private (Owner and Tenant)
 */
router.put('/:id', async (req, res, next) => {
    const userId = req.user.user_id;
    const role = req.user.role;
    const paymentId = req.params.id;
    const { status } = req.body;

    if (!status || (status !== 'Paid' && status !== 'Pending')) {
        return res.status(400).json({
            success: false,
            message: 'Valid status ("Paid" or "Pending") is required.'
        });
    }

    try {
        let authorized = false;

        if (role === 'owner') {
            // Verify that the payment belongs to a tenant of the owner
            const [paymentCheck] = await db.query(
                `SELECT pay.payment_id 
                 FROM Payments pay 
                 JOIN Tenants t ON pay.tenant_id = t.tenant_id 
                 JOIN Properties p ON t.property_id = p.property_id 
                 WHERE pay.payment_id = ? AND p.owner_id = ?`,
                [paymentId, userId]
            );
            if (paymentCheck.length > 0) {
                authorized = true;
            }
        } else {
            // Tenant: Can only update if the payment belongs to their lease
            const [paymentCheck] = await db.query(
                `SELECT pay.payment_id 
                 FROM Payments pay 
                 JOIN Tenants t ON pay.tenant_id = t.tenant_id 
                 WHERE pay.payment_id = ? AND t.user_id = ?`,
                [paymentId, userId]
            );
            if (paymentCheck.length > 0) {
                authorized = true;
            }
        }

        if (!authorized) {
            return res.status(404).json({
                success: false,
                message: 'Payment record not found or you are not authorized to update it.'
            });
        }

        // Perform update
        await db.query(
            'UPDATE Payments SET status = ? WHERE payment_id = ?',
            [status, paymentId]
        );

        return res.json({
            success: true,
            message: `Payment status updated to ${status} successfully.`
        });

    } catch (error) {
        next(error);
    }
});

module.exports = router;
