// File Path: rpms/backend/middleware/authMiddleware.js

const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

/**
 * Middleware to verify that the request contains a valid JWT token
 * in the Authorization header (Bearer <token>).
 */
const verifyToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    
    // Check if Authorization header is present
    if (!authHeader) {
        return res.status(401).json({
            success: false,
            message: 'Access Denied: No Authorization header provided.'
        });
    }

    // Extract token from Bearer scheme
    const token = authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Access Denied: Token missing from Bearer authorization.'
        });
    }

    try {
        // Verify token with signature
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'rpms_jwt_super_secret_key_12345');
        
        // Attach user info to the request object for use in route handlers
        req.user = decoded;
        next();
    } catch (error) {
        return res.status(403).json({
            success: false,
            message: 'Forbidden: Invalid, tampered, or expired token.'
        });
    }
};

/**
 * Middleware factory to restrict route access to specific roles (e.g. 'owner', 'tenant').
 * Assumes verifyToken has already been executed.
 */
const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(500).json({
                success: false,
                message: 'Internal server authorization configuration error.'
            });
        }

        // Check if the user's role matches any of the allowed roles
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Forbidden: Access restricted to roles: [${allowedRoles.join(', ')}].`
            });
        }

        next();
    };
};

module.exports = {
    verifyToken,
    authorizeRoles
};
