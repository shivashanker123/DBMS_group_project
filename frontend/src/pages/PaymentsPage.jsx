// File Path: rpms/frontend/src/pages/PaymentsPage.jsx

import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const PaymentsPage = () => {
    const { token, user } = useContext(AuthContext);
    const isOwner = user.role === 'owner';

    // Page state
    const [payments, setPayments] = useState([]);
    const [tenants, setTenants] = useState([]); // Loaded for owner to select tenant
    const [formData, setFormData] = useState({
        tenant_id: '',
        amount: '',
        payment_date: '',
        status: 'Pending'
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Fetch payments list and (optionally) active tenants if owner
    const fetchPaymentsData = async () => {
        try {
            const headers = { 'Authorization': `Bearer ${token}` };
            const resPayments = await fetch('http://localhost:5000/api/payments', { headers }).then(r => r.json());
            
            if (resPayments.success) {
                setPayments(resPayments.data);
            } else {
                setError(resPayments.message || 'Failed to fetch payments.');
            }

            if (isOwner) {
                const resTenants = await fetch('http://localhost:5000/api/tenants', { headers }).then(r => r.json());
                if (resTenants.success) {
                    setTenants(resTenants.data);
                }
            }
        } catch (err) {
            setError('Error connecting to the API server.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPaymentsData();
    }, [token]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError('');
        setSuccess('');
    };

    // Record Payment (Calls the Stored Procedure through POST /api/payments)
    const handleSubmit = async (e) => {
        e.preventDefault();
        const { tenant_id, amount, payment_date, status } = formData;

        if (!amount || !payment_date) {
            setError('Please fill in the required payment fields.');
            return;
        }

        if (isOwner && !tenant_id) {
            setError('Please select a tenant to log this payment.');
            return;
        }

        try {
            const payload = {
                amount: parseFloat(amount),
                payment_date,
                status
            };

            // Only attach tenant_id if owner
            if (isOwner) {
                payload.tenant_id = parseInt(tenant_id);
            }

            const response = await fetch('http://localhost:5000/api/payments', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to record payment.');
            }

            setSuccess(data.message);
            setFormData({
                tenant_id: '',
                amount: '',
                payment_date: '',
                status: 'Pending'
            });
            fetchPaymentsData(); // Reload list

        } catch (err) {
            setError(err.message || 'An error occurred.');
        }
    };

    // Toggle Payment Status
    const handleStatusToggle = async (paymentId, currentStatus) => {
        const nextStatus = currentStatus === 'Paid' ? 'Pending' : 'Paid';
        try {
            const response = await fetch(`http://localhost:5000/api/payments/${paymentId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ status: nextStatus })
            });

            const data = await response.json();

            if (response.ok) {
                setSuccess(data.message);
                fetchPaymentsData(); // Reload list
            } else {
                setError(data.message || 'Failed to update payment status.');
            }
        } catch (err) {
            setError('Error updating status.');
        }
    };

    const formatDate = (isoString) => {
        if (!isoString) return '';
        const d = new Date(isoString);
        return d.toLocaleDateString('en-IN');
    };

    return (
        <div className="animate-fade-in" style={styles.layout}>
            {/* Form Column */}
            <div style={styles.formCol}>
                <div className="form-card" style={{ width: '100%', maxWidth: 'none' }}>
                    <h3 style={styles.formTitle}>
                        {isOwner ? 'Record Tenant Payment' : 'Self-Report Rent Payment'}
                    </h3>
                    <p style={styles.formSubtitle}>
                        {isOwner 
                            ? 'Logs a transaction manually via database stored procedure' 
                            : 'Log your transaction details to notify your property owner'}
                    </p>

                    {error && <div className="text-danger" style={styles.banner}>{error}</div>}
                    {success && <div className="text-success" style={styles.banner}>{success}</div>}

                    <form onSubmit={handleSubmit}>
                        {isOwner && (
                            <div className="form-group">
                                <label className="form-label">Select Tenant</label>
                                <select
                                    name="tenant_id"
                                    className="form-select"
                                    value={formData.tenant_id}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">-- Choose Occupant --</option>
                                    {tenants.map((t) => (
                                        <option key={t.tenant_id} value={t.tenant_id}>
                                            {t.tenant_name} ({t.property_title})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className="form-group">
                            <label className="form-label">Paid Amount (INR)</label>
                            <input
                                type="number"
                                name="amount"
                                className="form-input"
                                placeholder="e.g. 12000.00"
                                value={formData.amount}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Payment Date</label>
                            <input
                                type="date"
                                name="payment_date"
                                className="form-input"
                                value={formData.payment_date}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Payment Status</label>
                            <select
                                name="status"
                                className="form-select"
                                value={formData.status}
                                onChange={handleChange}
                                required
                            >
                                <option value="Pending">Pending (Verification Needed)</option>
                                <option value="Paid">Paid</option>
                            </select>
                        </div>

                        <button type="submit" className="btn btn-primary btn-full" style={{ marginTop: '1.25rem' }}>
                            Submit Payment Record
                        </button>
                    </form>
                </div>
            </div>

            {/* List Column */}
            <div style={styles.listCol}>
                <h3 style={styles.listTitle}>
                    {isOwner ? 'All Tenants Payment Ledger' : 'My Rent Payment Logs'} ({payments.length})
                </h3>

                {loading ? (
                    <p>Loading transactions...</p>
                ) : payments.length === 0 ? (
                    <div style={styles.emptyState}>
                        <p style={{ color: '#94a3b8' }}>No payment transactions have been logged yet.</p>
                    </div>
                ) : (
                    <div className="table-container">
                        <table className="custom-table">
                            <thead>
                                <tr>
                                    {isOwner && <th>Tenant</th>}
                                    <th>Property</th>
                                    <th>Amount</th>
                                    <th>Payment Date</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {payments.map((p) => (
                                    <tr key={p.payment_id}>
                                        {isOwner && (
                                            <td>
                                                <strong style={{ color: '#f8fafc' }}>{p.tenant_name}</strong>
                                            </td>
                                        )}
                                        <td>
                                            <strong style={{ color: '#94a3b8' }}>{p.property_title}</strong>
                                        </td>
                                        <td>
                                            <strong style={{ color: '#06b6d4' }}>₹{p.amount}</strong>
                                        </td>
                                        <td>{formatDate(p.payment_date)}</td>
                                        <td>
                                            <StatusBadge status={p.status} />
                                        </td>
                                        <td>
                                            <button 
                                                className="btn btn-secondary"
                                                style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem' }}
                                                onClick={() => handleStatusToggle(p.payment_id, p.status)}
                                            >
                                                Toggle status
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
        flex: '1 1 350px',
    },
    listCol: {
        flex: '2 2 550px',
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

export default PaymentsPage;
