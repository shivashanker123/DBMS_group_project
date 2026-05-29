// File Path: rpms/frontend/src/components/Navbar.jsx

import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const Navbar = () => {
    const { user, isAuthenticated, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    return (
        <nav style={styles.navBar}>
            <div style={styles.navContainer}>
                <Link to="/" style={styles.logo}>
                    <span style={styles.logoText}>RP</span>MS
                </Link>

                <div style={styles.navLinks}>
                    {isAuthenticated ? (
                        <>
                            {/* Role-Specific Links */}
                            {user.role === 'owner' ? (
                                <>
                                    <Link to="/owner-dashboard" style={styles.link}>Dashboard</Link>
                                    <Link to="/properties" style={styles.link}>Properties</Link>
                                    <Link to="/tenants" style={styles.link}>Tenants</Link>
                                    <Link to="/payments" style={styles.link}>Payments</Link>
                                    <Link to="/maintenance" style={styles.link}>Maintenance</Link>
                                </>
                            ) : (
                                <>
                                    <Link to="/tenant-dashboard" style={styles.link}>Dashboard</Link>
                                    <Link to="/maintenance" style={styles.link}>Maintenance</Link>
                                </>
                            )}
                            
                            {/* Session profile and Logout */}
                            <span style={styles.userInfo}>
                                Hello, <strong style={styles.username}>{user.name}</strong> ({user.role})
                            </span>
                            <button onClick={handleLogout} style={styles.logoutBtn}>
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" style={styles.link}>Login</Link>
                            <Link to="/register" style={styles.registerBtn}>Register</Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
};

// Premium styling tokens using standard CSS in JS for component specific details
const styles = {
    navBar: {
        background: 'rgba(19, 26, 44, 0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        padding: '0.85rem 1.5rem',
    },
    navContainer: {
        maxWidth: '1280px',
        margin: '0 auto',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    logo: {
        fontSize: '1.4rem',
        fontWeight: '800',
        letterSpacing: '1px',
        color: '#f8fafc',
    },
    logoText: {
        color: '#4f46e5',
    },
    navLinks: {
        display: 'flex',
        alignItems: 'center',
        gap: '1.25rem',
    },
    link: {
        fontSize: '0.9rem',
        fontWeight: '600',
        color: '#94a3b8',
        transition: 'color 0.2s',
        padding: '0.4rem 0.6rem',
        borderRadius: '6px',
    },
    registerBtn: {
        background: '#4f46e5',
        color: '#ffffff',
        fontSize: '0.9rem',
        fontWeight: '600',
        padding: '0.5rem 1rem',
        borderRadius: '8px',
        boxShadow: '0 4px 10px rgba(79, 70, 229, 0.3)',
    },
    userInfo: {
        fontSize: '0.85rem',
        color: '#94a3b8',
        borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
        paddingLeft: '1.25rem',
    },
    username: {
        color: '#f8fafc',
    },
    logoutBtn: {
        background: 'rgba(239, 68, 68, 0.15)',
        border: '1px solid rgba(239, 68, 68, 0.25)',
        color: '#ef4444',
        fontSize: '0.85rem',
        fontWeight: '700',
        padding: '0.4rem 0.85rem',
        borderRadius: '6px',
        cursor: 'pointer',
    }
};

export default Navbar;
export { styles }; // export styles if needed for alignment
