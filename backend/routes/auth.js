// File Path: rpms/backend/routes/auth.js

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const dotenv = require('dotenv');

dotenv.config();

const SALT_ROUNDS = 10;
const JWT_SECRET = process.env.JWT_SECRET || 'rpms_jwt_super_secret_key_12345';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user (Owner or Tenant)
 * @access  Public
 */
router.post('/register', async (req, res, next) => {
    const { name, email, password, role } = req.body;

    // 1. Basic validation
    if (!name || !email || !password || !role) {
        return res.status(400).json({
            success: false,
            message: 'All fields (name, email, password, role) are required.'
        });
    }

    if (role !== 'owner' && role !== 'tenant') {
        return res.status(400).json({
            success: false,
            message: 'Invalid role. Allowed roles are: owner, tenant.'
        });
    }

    try {
        // 2. Check if user already exists
        const [existingUser] = await db.query(
            'SELECT user_id FROM Users WHERE email = ?',
            [email]
        );

        if (existingUser.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'A user with this email address already exists.'
            });
        }

        // 3. Hash the password with bcrypt (minimum 10 rounds)
        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

        // 4. Insert user into Database (parameterized query)
        const [result] = await db.query(
            'INSERT INTO Users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
            [name, email, passwordHash, role]
        );

        const newUserId = result.insertId;

        // 5. Generate JWT token
        const token = jwt.sign(
            { user_id: newUserId, name, email, role },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        // 6. Return response (never return plain text passwords or hashes)
        return res.status(201).json({
            success: true,
            message: 'User registered successfully.',
            token,
            user: {
                user_id: newUserId,
                name,
                email,
                role
            }
        });

    } catch (error) {
        next(error);
    }
});

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user & get JWT token
 * @access  Public
 */
router.post('/login', async (req, res, next) => {
    const { email, password } = req.body;

    // 1. Basic validation
    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Both email and password are required.'
        });
    }

    try {
        // 2. Find user in database
        const [users] = await db.query(
            'SELECT user_id, name, email, password_hash, role FROM Users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        const user = users[0];

        // 3. Compare passwords using bcrypt.compare
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        // 4. Generate JWT token
        const token = jwt.sign(
            { user_id: user.user_id, name: user.name, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        // 5. Return success and user info (excluding password hash)
        return res.json({
            success: true,
            message: 'Login successful.',
            token,
            user: {
                user_id: user.user_id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        next(error);
    }
});

module.exports = router;
