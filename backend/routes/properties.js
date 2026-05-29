// File Path: rpms/backend/routes/properties.js

const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

// Protect all routes in this file - Owners only
router.use(verifyToken);
router.use(authorizeRoles('owner'));

/**
 * @route   GET /api/properties
 * @desc    Get all properties owned by the authenticated owner
 * @access  Private (Owner only)
 */
router.get('/', async (req, res, next) => {
    const ownerId = req.user.user_id;

    try {
        const [properties] = await db.query(
            'SELECT * FROM Properties WHERE owner_id = ? ORDER BY property_id DESC',
            [ownerId]
        );
        
        return res.json({
            success: true,
            data: properties
        });
    } catch (error) {
        next(error);
    }
});

/**
 * @route   POST /api/properties
 * @desc    Add a new property
 * @access  Private (Owner only)
 */
router.post('/', async (req, res, next) => {
    const ownerId = req.user.user_id;
    const { title, address, city, rent_amount, num_rooms, description } = req.body;

    // Validation
    if (!title || !address || !city || rent_amount === undefined || num_rooms === undefined) {
        return res.status(400).json({
            success: false,
            message: 'Fields (title, address, city, rent_amount, num_rooms) are required.'
        });
    }

    if (isNaN(rent_amount) || rent_amount <= 0) {
        return res.status(400).json({
            success: false,
            message: 'Rent amount must be a positive number.'
        });
    }

    if (isNaN(num_rooms) || num_rooms < 1) {
        return res.status(400).json({
            success: false,
            message: 'Number of rooms must be at least 1.'
        });
    }

    try {
        const [result] = await db.query(
            `INSERT INTO Properties (owner_id, title, address, city, rent_amount, num_rooms, description) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [ownerId, title, address, city, rent_amount, num_rooms, description || null]
        );

        return res.status(201).json({
            success: true,
            message: 'Property added successfully.',
            data: {
                property_id: result.insertId,
                owner_id: ownerId,
                title,
                address,
                city,
                rent_amount,
                num_rooms,
                description
            }
        });
    } catch (error) {
        next(error);
    }
});

/**
 * @route   PUT /api/properties/:id
 * @desc    Edit an existing property (Only if owned by the caller)
 * @access  Private (Owner only)
 */
router.put('/:id', async (req, res, next) => {
    const ownerId = req.user.user_id;
    const propertyId = req.params.id;
    const { title, address, city, rent_amount, num_rooms, description } = req.body;

    // Validation
    if (!title || !address || !city || rent_amount === undefined || num_rooms === undefined) {
        return res.status(400).json({
            success: false,
            message: 'Fields (title, address, city, rent_amount, num_rooms) are required.'
        });
    }

    try {
        // Update property only if it belongs to the authenticated owner (enforces data isolation)
        const [result] = await db.query(
            `UPDATE Properties 
             SET title = ?, address = ?, city = ?, rent_amount = ?, num_rooms = ?, description = ? 
             WHERE property_id = ? AND owner_id = ?`,
            [title, address, city, rent_amount, num_rooms, description || null, propertyId, ownerId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Property not found or you are not authorized to edit this property.'
            });
        }

        return res.json({
            success: true,
            message: 'Property updated successfully.',
            data: {
                property_id: propertyId,
                owner_id: ownerId,
                title,
                address,
                city,
                rent_amount,
                num_rooms,
                description
            }
        });
    } catch (error) {
        next(error);
    }
});

/**
 * @route   DELETE /api/properties/:id
 * @desc    Delete a property (Only if owned by the caller)
 * @access  Private (Owner only)
 */
router.delete('/:id', async (req, res, next) => {
    const ownerId = req.user.user_id;
    const propertyId = req.params.id;

    try {
        // Delete only if it belongs to the authenticated owner (enforces data isolation)
        const [result] = await db.query(
            'DELETE FROM Properties WHERE property_id = ? AND owner_id = ?',
            [propertyId, ownerId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Property not found or you are not authorized to delete this property.'
            });
        }

        return res.json({
            success: true,
            message: 'Property deleted successfully.'
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
