// File Path: rpms/frontend/src/pages/OwnerDashboard.jsx

import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const OwnerDashboard = () => {
    const { token } = useContext(AuthContext);

    // Summary statistics state
    const [stats, setStats] = useState({
        propertiesCount: 0,
        tenantsCount: 0,
        pendingPaymentsCount: 0,
        pendingMaintenanceCount: 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                // Fetch stats concurrently from backend
                const headers = { 'Authorization': `Bearer ${token}` };

                const [resProps, resTenants, resPayments, resMaint] = await Promise.all([
                    fetch('http://localhost:5000/api/properties', { headers }).then(r => r.json()),
                    fetch('http://localhost:5000/api/tenants', { headers }).then(r => r.json()),
                    fetch('http://localhost:5000/api/payments', { headers }).then(r => r.json()),
                    fetch('http://localhost:5000/api/maintenance', { headers }).then(r => r.json())
                ]);

                // Verify API successes
                const props = resProps.success ? resProps.data : [];
                const tenants = resTenants.success ? resTenants.data : [];
                const payments = resPayments.success ? resPayments.data : [];
                const maintenance = resMaint.success ? resMaint.data : [];

                // Aggregate metrics
                const pendingPayments = payments.filter(p => p.status === 'Pending').length;
                const pendingMaint = maintenance.filter(m => m.status === 'Pending' || m.status === 'In Progress').length;

                setStats({
                    propertiesCount: props.length,
                    tenantsCount: tenants.length,
                    pendingPaymentsCount: pendingPayments,
                    pendingMaintenanceCount: pendingMaint
                });

            } catch (err) {
                console.error("Dashboard load failed:", err);
                setError('Failed to fetch dashboard summary metrics.');
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, [token]);

    if (loading) {
        return (
            <div style={styles.loaderContainer}>
                <h3>Calculating metrics...</h3>
            </div>
        );
    }

    return (
        <div className="animate-fade-in" style={{ paddingBottom: '3rem' }}>
            <div style={styles.header}>
                <h1 style={styles.title}>Owner Dashboard</h1>
                <p style={styles.subtitle}>Overview of your real estate portfolio operations</p>
            </div>

            {error && <div className="text-danger" style={{ marginBottom: '1.5rem' }}>{error}</div>}

            {/* Metrics cards grid */}
            <div className="grid-cols-3" style={{ marginBottom: '3rem' }}>
                <div className="dashboard-card" style={styles.cardAccent}>
                    <span style={styles.cardIcon}>🏢</span>
                    <h3 style={styles.cardLabel}>Properties Owned</h3>
                    <p style={styles.cardValue}>{stats.propertiesCount}</p>
                </div>

                <div className="dashboard-card" style={styles.cardAccent}>
                    <span style={styles.cardIcon}>👥</span>
                    <h3 style={styles.cardLabel}>Active Leases</h3>
                    <p style={styles.cardValue}>{stats.tenantsCount}</p>
                </div>

                <div className="dashboard-card" style={styles.cardAccent}>
                    <span style={styles.cardIcon}>⏳</span>
                    <h3 style={styles.cardLabel}>Pending Payments</h3>
                    <p style={styles.cardValue} className={stats.pendingPaymentsCount > 0 ? "text-warning" : "text-success"}>
                        {stats.pendingPaymentsCount}
                    </p>
                </div>

                <div className="dashboard-card" style={styles.cardAccent}>
                    <span style={styles.cardIcon}>🛠️</span>
                    <h3 style={styles.cardLabel}>Open Maintenance Issues</h3>
                    <p style={styles.cardValue} className={stats.pendingMaintenanceCount > 0 ? "text-danger" : "text-success"}>
                        {stats.pendingMaintenanceCount}
                    </p>
                </div>
            </div>

            {/* Quick Actions / Routing Panel */}
            <div style={styles.quickActionsSection}>
                <h2 style={styles.sectionTitle}>Portfolio Management Portal</h2>
                <div style={styles.actionsGrid}>
                    <Link to="/properties" style={styles.actionItem}>
                        <h4>Manage Properties</h4>
                        <p>View, list, update pricing, room details, and remove listings.</p>
                        <span style={styles.arrow}>→</span>
                    </Link>

                    <Link to="/tenants" style={styles.actionItem}>
                        <h4>Manage Tenants</h4>
                        <p>Draft leases, assign users to rooms, and manage occupancy durations.</p>
                        <span style={styles.arrow}>→</span>
                    </Link>

                    <Link to="/payments" style={styles.actionItem}>
                        <h4>Track Payments</h4>
                        <p>Record rent logs via DBMS procedures, check invoices, and update status.</p>
                        <span style={styles.arrow}>→</span>
                    </Link>

                    <Link to="/maintenance" style={styles.actionItem}>
                        <h4>Maintenance Requests</h4>
                        <p>Inspect requests from tenants, update workflow states, and mark resolved.</p>
                        <span style={styles.arrow}>→</span>
                    </Link>
                </div>
            </div>
        </div>
    );
};

const styles = {
    loaderContainer: {
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '60vh',
    },
    header: {
        marginBottom: '2.5rem',
    },
    title: {
        fontSize: '2.25rem',
        fontWeight: '800',
        color: '#f8fafc',
    },
    subtitle: {
        fontSize: '1rem',
        color: '#94a3b8',
    },
    cardAccent: {
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
    },
    cardIcon: {
        fontSize: '2rem',
        marginBottom: '0.75rem',
    },
    cardLabel: {
        fontSize: '0.9rem',
        fontWeight: '600',
        color: '#94a3b8',
        textTransform: 'uppercase',
    },
    cardValue: {
        fontSize: '2.5rem',
        fontWeight: '800',
        color: '#f8fafc',
        marginTop: '0.25rem',
    },
    quickActionsSection: {
        marginTop: '2rem',
    },
    sectionTitle: {
        fontSize: '1.5rem',
        fontWeight: '700',
        color: '#f8fafc',
        marginBottom: '1.5rem',
    },
    actionsGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '1.5rem',
    },
    actionItem: {
        background: 'rgba(19, 26, 44, 0.4)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '12px',
        padding: '1.75rem',
        display: 'block',
        position: 'relative',
        transition: 'all 0.3s ease',
        cursor: 'pointer',
    },
    actionItemText: {
        color: '#f8fafc',
    },
    arrow: {
        position: 'absolute',
        bottom: '1.5rem',
        right: '1.5rem',
        fontSize: '1.25rem',
        color: '#4f46e5',
        transition: 'transform 0.2s',
    }
};

// Add hover effects via standard CSS inject or hover styling triggers if required
export default OwnerDashboard;
