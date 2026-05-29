// File Path: rpms/frontend/src/pages/TenantDashboard.jsx

import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const TenantDashboard = () => {
    const { token, user } = useContext(AuthContext);

    // Tenant dashboard states
    const [lease, setLease] = useState(null);
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchTenantData = async () => {
            try {
                const headers = { 'Authorization': `Bearer ${token}` };

                // Fetch lease details and payments history
                const [resLease, resPayments] = await Promise.all([
                    fetch('http://localhost:5000/api/tenants/my-lease', { headers }).then(r => r.json()),
                    fetch('http://localhost:5000/api/payments', { headers }).then(r => r.json())
                ]);

                if (resLease.success) {
                    setLease(resLease.data);
                } else {
                    setError('Failed to fetch lease details.');
                }

                if (resPayments.success) {
                    setPayments(resPayments.data);
                }

            } catch (err) {
                console.error("Error loading tenant dashboard:", err);
                setError('Failed to load dashboard data.');
            } finally {
                setLoading(false);
            }
        };

        fetchTenantData();
    }, [token]);

    const formatDate = (isoString) => {
        if (!isoString) return '';
        const d = new Date(isoString);
        return d.toLocaleDateString('en-IN');
    };

    if (loading) {
        return (
            <div style={styles.loaderContainer}>
                <h3>Loading active lease details...</h3>
            </div>
        );
    }

    // Unassigned Tenant state
    if (!lease) {
        return (
            <div className="animate-fade-in" style={styles.unleasedContainer}>
                <div style={styles.alertCard}>
                    <span style={{ fontSize: '3rem', marginBottom: '1rem', display: 'block' }}>⚠️</span>
                    <h2 style={{ marginBottom: '0.75rem', color: '#f8fafc' }}>No Active Lease Agreement</h2>
                    <p style={{ color: '#94a3b8', maxWidth: '500px', margin: '0 auto 1.5rem', lineHeight: '1.6' }}>
                        Your email address has not been assigned to a property lease yet. 
                        Please contact your landlord/owner and provide your registered email: 
                        <strong style={{ color: '#06b6d4', display: 'block', marginTop: '0.5rem' }}>{user ? user.email : 'Check your account settings'}</strong>
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
                        <Link to="/" className="btn btn-secondary">Go Home</Link>
                    </div>
                </div>
            </div>
        );
    }

    // Aggregate statistics
    const totalPaid = payments
        .filter(p => p.status === 'Paid')
        .reduce((sum, p) => sum + parseFloat(p.amount), 0);
    const totalPendingCount = payments.filter(p => p.status === 'Pending').length;

    return (
        <div className="animate-fade-in" style={{ paddingBottom: '3rem' }}>
            {/* Header */}
            <div style={styles.header}>
                <h1 style={styles.title}>Tenant Dashboard</h1>
                <p style={styles.subtitle}>Welcome home! Manage your tenancy operations here.</p>
            </div>

            {error && <div className="text-danger" style={{ marginBottom: '1.5rem' }}>{error}</div>}

            {/* Dashboard metrics */}
            <div className="grid-cols-3" style={{ marginBottom: '2.5rem' }}>
                <div className="dashboard-card" style={styles.metricCard}>
                    <h4>Monthly Rent Due</h4>
                    <p style={styles.metricValue}>₹{lease.rent_amount}</p>
                    <span style={styles.metricSub}>Due on: 1st of every month</span>
                </div>

                <div className="dashboard-card" style={styles.metricCard}>
                    <h4>Total Paid to Date</h4>
                    <p style={styles.metricValue} className="text-success">₹{totalPaid.toFixed(2)}</p>
                    <span style={styles.metricSub}>All verified payments</span>
                </div>

                <div className="dashboard-card" style={styles.metricCard}>
                    <h4>Pending Verifications</h4>
                    <p style={styles.metricValue} className={totalPendingCount > 0 ? "text-warning" : "text-success"}>
                        {totalPendingCount}
                    </p>
                    <span style={styles.metricSub}>Awaiting landlord approval</span>
                </div>
            </div>

            {/* Main Info Blocks */}
            <div style={styles.detailsGrid}>
                {/* Property & Landlord Block */}
                <div className="dashboard-card" style={{ flex: '1 1 450px' }}>
                    <h3 style={styles.sectionHeader}>🏢 Property & Landlord Details</h3>
                    <div style={styles.infoBlock}>
                        <div style={styles.infoRow}>
                            <span>Property Name:</span>
                            <strong>{lease.property_title}</strong>
                        </div>
                        <div style={styles.infoRow}>
                            <span>Address:</span>
                            <strong>{lease.address}, {lease.city}</strong>
                        </div>
                        <div style={styles.infoRow}>
                            <span>Rooms/Spaces:</span>
                            <strong>{lease.num_rooms} BHK</strong>
                        </div>
                        {lease.description && (
                            <div style={styles.infoRow}>
                                <span>Overview:</span>
                                <strong>{lease.description}</strong>
                            </div>
                        )}
                        <hr style={styles.divider} />
                        <div style={styles.infoRow}>
                            <span>Landlord:</span>
                            <strong>{lease.owner_name}</strong>
                        </div>
                        <div style={styles.infoRow}>
                            <span>Landlord Contact:</span>
                            <strong>{lease.owner_email}</strong>
                        </div>
                        <div style={styles.infoRow}>
                            <span>My Contact phone:</span>
                            <strong>{lease.phone}</strong>
                        </div>
                    </div>
                </div>

                {/* Lease & Shortcuts Block */}
                <div className="dashboard-card" style={{ flex: '1 1 350px', display: 'flex', flexDirection: 'column' }}>
                    <h3 style={styles.sectionHeader}>📅 Lease Agreement Terms</h3>
                    <div style={styles.infoBlock}>
                        <div style={styles.infoRow}>
                            <span>Lease Start Date:</span>
                            <strong>{formatDate(lease.lease_start)}</strong>
                        </div>
                        <div style={styles.infoRow}>
                            <span>Lease End Date:</span>
                            <strong>{formatDate(lease.lease_end)}</strong>
                        </div>
                    </div>

                    <div style={styles.shortcutsBox}>
                        <h4 style={{ marginBottom: '1rem', color: '#f8fafc' }}>Quick Links</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <Link to="/payments" className="btn btn-primary" style={{ width: '100%' }}>
                                Log/View Rent Payments
                            </Link>
                            <Link to="/maintenance" className="btn btn-secondary" style={{ width: '100%' }}>
                                Request Maintenance
                            </Link>
                        </div>
                    </div>
                </div>
            </div>

            {/* Recent Payments Section */}
            <div style={{ marginTop: '2.5rem' }}>
                <h3 style={styles.sectionHeader}>💳 Recent Transactions</h3>
                {payments.length === 0 ? (
                    <p style={{ color: '#94a3b8', padding: '1rem' }}>No payments logged yet. Use the payments page to record your first transaction.</p>
                ) : (
                    <div className="table-container" style={{ marginTop: '0.75rem' }}>
                        <table className="custom-table">
                            <thead>
                                <tr>
                                    <th>Invoice Date</th>
                                    <th>Property</th>
                                    <th>Amount Paid</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {payments.slice(0, 4).map((p) => (
                                    <tr key={p.payment_id}>
                                        <td>{formatDate(p.payment_date)}</td>
                                        <td>{p.property_title}</td>
                                        <td style={{ color: '#06b6d4', fontWeight: '700' }}>₹{p.amount}</td>
                                        <td>
                                            <StatusBadge status={p.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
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
    unleasedContainer: {
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '70vh',
    },
    alertCard: {
        background: 'rgba(19, 26, 44, 0.6)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '20px',
        padding: '3rem',
        textAlign: 'center',
        boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
    },
    header: {
        marginBottom: '2rem',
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
    metricCard: {
        display: 'flex',
        flexDirection: 'column',
    },
    metricValue: {
        fontSize: '2rem',
        fontWeight: '800',
        margin: '0.25rem 0',
    },
    metricSub: {
        fontSize: '0.8rem',
        color: '#64748b',
    },
    detailsGrid: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '2rem',
    },
    sectionHeader: {
        fontSize: '1.25rem',
        fontWeight: '700',
        color: '#f8fafc',
        marginBottom: '1.25rem',
    },
    infoBlock: {
        display: 'flex',
        flexDirection: 'column',
        gap: '0.85rem',
    },
    infoRow: {
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: '0.95rem',
    },
    divider: {
        border: 'none',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        margin: '0.5rem 0',
    },
    shortcutsBox: {
        marginTop: 'auto',
        background: 'rgba(255, 255, 255, 0.02)',
        border: '1px solid rgba(255, 255, 255, 0.04)',
        padding: '1.25rem',
        borderRadius: '8px',
    }
};

export default TenantDashboard;
