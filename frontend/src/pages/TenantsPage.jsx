// File Path: rpms/frontend/src/pages/TenantsPage.jsx

import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const TenantsPage = () => {
    const { token } = useContext(AuthContext);

    // Page state variables
    const [tenants, setTenants] = useState([]);
    const [properties, setProperties] = useState([]); // Used to fill dropdown select
    const [formData, setFormData] = useState({
        email: '',
        property_id: '',
        phone: '',
        lease_start: '',
        lease_end: ''
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Fetch tenants and properties concurrently
    const fetchData = async () => {
        try {
            const headers = { 'Authorization': `Bearer ${token}` };
            const [resTenants, resProps] = await Promise.all([
                fetch('http://localhost:5000/api/tenants', { headers }).then(r => r.json()),
                fetch('http://localhost:5000/api/properties', { headers }).then(r => r.json())
            ]);

            if (resTenants.success) setTenants(resTenants.data);
            if (resProps.success) setProperties(resProps.data);

            if (!resTenants.success || !resProps.success) {
                setError('Failed to fetch some resources.');
            }
        } catch (err) {
            setError('Error connecting to the API server.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [token]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError('');
        setSuccess('');
    };

    // Handle Assign Tenant Lease
    const handleSubmit = async (e) => {
        e.preventDefault();
        const { email, property_id, phone, lease_start, lease_end } = formData;

        if (!email || !property_id || !phone || !lease_start || !lease_end) {
            setError('Please provide all details.');
            return;
        }

        try {
            const response = await fetch('http://localhost:5000/api/tenants', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    email,
                    property_id: parseInt(property_id),
                    phone,
                    lease_start,
                    lease_end
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Lease creation failed.');
            }

            setSuccess(data.message);
            setFormData({
                email: '',
                property_id: '',
                phone: '',
                lease_start: '',
                lease_end: ''
            });
            fetchData(); // Reload lists

        } catch (err) {
            setError(err.message || 'An error occurred.');
        }
    };

    // Terminate Lease
    const handleRemoveLease = async (id) => {
        if (!window.confirm('Are you sure you want to terminate this lease? This will delete the tenant record and cascade-delete their payment records and maintenance tickets.')) {
            return;
        }

        try {
            const response = await fetch(`http://localhost:5000/api/tenants/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const data = await response.json();

            if (response.ok) {
                setSuccess(data.message);
                fetchData(); // Reload lists
            } else {
                setError(data.message || 'Lease termination failed.');
            }
        } catch (err) {
            setError('Error connecting to the API server.');
        }
    };

    // Utility: Format Date string for view
    const formatDate = (isoString) => {
        if (!isoString) return '';
        const d = new Date(isoString);
        return d.toLocaleDateString('en-IN'); // Format DD/MM/YYYY
    };

    return (
        <div className="animate-fade-in" style={styles.layout}>
            {/* Form Column */}
            <div style={styles.formCol}>
                <div className="form-card" style={{ width: '100%', maxWidth: 'none' }}>
                    <h3 style={styles.formTitle}>Assign Tenant (New Lease)</h3>
                    <p style={styles.formSubtitle}>Link a registered tenant user to a property</p>

                    {error && <div className="text-danger" style={styles.banner}>{error}</div>}
                    {success && <div className="text-success" style={styles.banner}>{success}</div>}

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label">Tenant Email Address</label>
                            <input
                                type="email"
                                name="email"
                                className="form-input"
                                placeholder="e.g. tenant@example.com"
                                value={formData.email}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Assign Property</label>
                            <select
                                name="property_id"
                                className="form-select"
                                value={formData.property_id}
                                onChange={handleChange}
                                required
                            >
                                <option value="">-- Select Property --</option>
                                {properties.map((p) => (
                                    <option key={p.property_id} value={p.property_id}>
                                        {p.title} (Rent: ₹{p.rent_amount})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Tenant Phone Number</label>
                            <input
                                type="text"
                                name="phone"
                                className="form-input"
                                placeholder="e.g. +91 9876543210"
                                value={formData.phone}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div style={styles.formRow}>
                            <div className="form-group" style={{ flex: 1 }}>
                                <label className="form-label">Lease Start Date</label>
                                <input
                                    type="date"
                                    name="lease_start"
                                    className="form-input"
                                    value={formData.lease_start}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="form-group" style={{ flex: 1 }}>
                                <label className="form-label">Lease End Date</label>
                                <input
                                    type="date"
                                    name="lease_end"
                                    className="form-input"
                                    value={formData.lease_end}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <button type="submit" className="btn btn-primary btn-full" style={{ marginTop: '1rem' }}>
                            Establish Lease Agreement
                        </button>
                    </form>
                </div>
            </div>

            {/* List Column */}
            <div style={styles.listCol}>
                <h3 style={styles.listTitle}>Active Tenant Contracts ({tenants.length})</h3>
                
                {loading ? (
                    <p>Loading tenant leases...</p>
                ) : tenants.length === 0 ? (
                    <div style={styles.emptyState}>
                        <p style={{ color: '#94a3b8' }}>No tenants are currently assigned to your properties.</p>
                    </div>
                ) : (
                    <div className="table-container">
                        <table className="custom-table">
                            <thead>
                                <tr>
                                    <th>Tenant / Contact</th>
                                    <th>Assigned Property</th>
                                    <th>Lease Duration</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tenants.map((t) => (
                                    <tr key={t.tenant_id}>
                                        <td>
                                            <strong style={{ color: '#f8fafc' }}>{t.tenant_name}</strong>
                                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{t.tenant_email}</div>
                                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>📞 {t.phone}</div>
                                        </td>
                                        <td>
                                            <strong style={{ color: '#06b6d4' }}>{t.property_title}</strong>
                                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>Monthly Rent: ₹{t.rent_amount}</div>
                                        </td>
                                        <td style={{ fontSize: '0.85rem' }}>
                                            <div>Start: {formatDate(t.lease_start)}</div>
                                            <div>End: {formatDate(t.lease_end)}</div>
                                        </td>
                                        <td>
                                            <button 
                                                className="btn btn-danger" 
                                                style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                                                onClick={() => handleRemoveLease(t.tenant_id)}
                                            >
                                                Evict
                                            </button>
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
    layout: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '2.5rem',
        marginTop: '1.5rem',
    },
    formCol: {
        flex: '1 1 400px',
    },
    listCol: {
        flex: '2 2 500px',
    },
    formTitle: {
        fontSize: '1.4rem',
        fontWeight: '800',
        color: '#f8fafc',
    },
    formSubtitle: {
        fontSize: '0.85rem',
        color: '#94a3b8',
        marginBottom: '1.5rem',
    },
    formRow: {
        display: 'flex',
        gap: '1rem',
    },
    banner: {
        padding: '0.65rem 1rem',
        borderRadius: '8px',
        fontSize: '0.85rem',
        fontWeight: '600',
        marginBottom: '1.25rem',
        background: 'rgba(255,255,255,0.02)',
        border: '1px solid rgba(255,255,255,0.05)',
    },
    listTitle: {
        fontSize: '1.4rem',
        fontWeight: '800',
        color: '#f8fafc',
        marginBottom: '1.25rem',
    },
    emptyState: {
        background: 'rgba(19, 26, 44, 0.2)',
        border: '1px dotted rgba(255, 255, 255, 0.1)',
        borderRadius: '12px',
        padding: '3rem',
        textAlign: 'center',
    }
};

export default TenantsPage;
