// File Path: rpms/frontend/src/pages/LandingPage.jsx

import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const LandingPage = () => {
    const { isAuthenticated, user } = useContext(AuthContext);

    return (
        <div style={styles.container} className="animate-fade-in">
            {/* Hero Section */}
            <div style={styles.heroSection}>
                <h1 style={styles.heroTitle}>
                    Modern Rental Management <br />
                    <span className="text-gradient">Simplified.</span>
                </h1>
                <p style={styles.heroSubtitle}>
                    A robust DBMS-driven portal for property owners to optimize leases, collect rent, 
                    and resolve tenant maintenance requests seamlessly.
                </p>

                <div style={styles.ctaWrapper}>
                    {isAuthenticated ? (
                        <Link 
                            to={user.role === 'owner' ? '/owner-dashboard' : '/tenant-dashboard'} 
                            className="btn btn-primary"
                        >
                            Go to Dashboard
                        </Link>
                    ) : (
                        <>
                            <Link to="/login" className="btn btn-primary">
                                Get Started
                            </Link>
                            <Link to="/register" className="btn btn-secondary">
                                Create Account
                            </Link>
                        </>
                    )}
                </div>
            </div>

            {/* Feature Cards Grid */}
            <div style={styles.featuresSection}>
                <h2 style={styles.sectionTitle}>Built for academic excellence & utility</h2>
                <div style={styles.featuresGrid}>
                    <div style={styles.featureCard}>
                        <div style={styles.featureIcon}>🏢</div>
                        <h3 style={styles.featureName}>Property Operations</h3>
                        <p style={styles.featureDesc}>
                            Owners can easily draft new rental listings, record rent amounts, set room counts, 
                            and control property availability.
                        </p>
                    </div>

                    <div style={styles.featureCard}>
                        <div style={styles.featureIcon}>🤝</div>
                        <h3 style={styles.featureName}>Robust Leases</h3>
                        <p style={styles.featureDesc}>
                            Register tenants, specify custom lease start/end periods, and track active 
                            lease contracts in full 3NF database layout.
                        </p>
                    </div>

                    <div style={styles.featureCard}>
                        <div style={styles.featureIcon}>💳</div>
                        <h3 style={styles.featureName}>Stored Procedures</h3>
                        <p style={styles.featureDesc}>
                            Financial transactions are logged safely using secure SQL procedures and triggers 
                            to ensure absolute audit integrity.
                        </p>
                    </div>
                </div>
            </div>

            {/* Academic Lab Details Footer */}
            <div style={styles.academicFooter}>
                <h4>JNTUH DBMS Lab Project Submission</h4>
                <p>Designed to demonstrate: Normalization, Cascading Joins, Stored Procedures, Triggers, and SQL Views.</p>
            </div>
        </div>
    );
};

const styles = {
    container: {
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '3rem 0',
    },
    heroSection: {
        textAlign: 'center',
        maxWidth: '800px',
        marginBottom: '5rem',
    },
    heroTitle: {
        fontSize: '3.5rem',
        fontWeight: 800,
        lineHeight: 1.2,
        letterSpacing: '-1px',
        color: '#f8fafc',
        marginBottom: '1.5rem',
    },
    heroSubtitle: {
        fontSize: '1.15rem',
        color: '#94a3b8',
        lineHeight: 1.6,
        marginBottom: '2.5rem',
        padding: '0 1rem',
    },
    ctaWrapper: {
        display: 'flex',
        justifyContent: 'center',
        gap: '1.25rem',
    },
    featuresSection: {
        width: '100%',
        maxWidth: '1100px',
        marginBottom: '5rem',
        textAlign: 'center',
    },
    sectionTitle: {
        fontSize: '2rem',
        fontWeight: 700,
        color: '#f8fafc',
        marginBottom: '2.5rem',
    },
    featuresGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '2rem',
        padding: '0 1rem',
    },
    featureCard: {
        background: 'rgba(19, 26, 44, 0.5)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '16px',
        padding: '2.25rem',
        textAlign: 'left',
        transition: 'all 0.3s ease',
    },
    featureIcon: {
        fontSize: '2.5rem',
        marginBottom: '1.25rem',
    },
    featureName: {
        fontSize: '1.25rem',
        fontWeight: 700,
        color: '#f8fafc',
        marginBottom: '0.75rem',
    },
    featureDesc: {
        fontSize: '0.95rem',
        color: '#94a3b8',
        lineHeight: 1.5,
    },
    academicFooter: {
        textAlign: 'center',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        width: '100%',
        maxWidth: '900px',
        paddingTop: '2.5rem',
        color: '#64748b',
    }
};

export default LandingPage;
