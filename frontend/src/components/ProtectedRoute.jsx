// File Path: rpms/frontend/src/components/ProtectedRoute.jsx

import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

/**
 * Route protection wrapper.
 * Checks authentication status and authorized user roles.
 */
const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, isAuthenticated, loading } = useContext(AuthContext);

    // If still resolving session, show loading placeholder
    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#0b0f19', color: '#f8fafc' }}>
                <h3>Loading session...</h3>
            </div>
        );
    }

    // Redirect to login if user is unauthenticated
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // Redirect if role is unauthorized for this page
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        // Redirect to owner dashboard or tenant dashboard accordingly
        return user.role === 'owner' 
            ? <Navigate to="/owner-dashboard" replace /> 
            : <Navigate to="/tenant-dashboard" replace />;
    }

    // Render child component if validation succeeds
    return children;
};

export default ProtectedRoute;
