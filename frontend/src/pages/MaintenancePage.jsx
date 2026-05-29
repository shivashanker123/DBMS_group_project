// File Path: rpms/frontend/src/pages/MaintenancePage.jsx

import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const MaintenancePage = () => {
    const { token, user } = useContext(AuthContext);
    const isOwner = user.role === 'owner';

    // State parameters
    const [requests, setRequests] = useState([]);
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Fetch maintenance requests
    const fetchRequests = async () => {
        try {
            const headers = { 'Authorization': `Bearer ${token}` };
            const response = await fetch('http://localhost:5000/api/maintenance', { headers });
            const data = await response.json();
            
            if (response.ok) {
                setRequests(data.data);
            } else {
                setError(data.message || 'Failed to fetch maintenance requests.');
            }
        } catch (err) {
            setError('Error connecting to the API server.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, [token]);

    // Handle Submit Maintenance (Tenant only)
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!description.trim()) {
            setError('Please enter a description of the issue.');
            return;
        }

        try {
            const response = await fetch('http://localhost:5000/api/maintenance', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ description })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Submission failed.');
            }

            setSuccess(data.message);
            setDescription('');
            setError('');
            fetchRequests(); // Reload requests list

        } catch (err) {
            setError(err.message || 'An error occurred.');
        }
    };

    // Update Request Status (Owner or Tenant can update)
    const handleStatusChange = async (requestId, nextStatus) => {
        try {
            const response = await fetch(`http://localhost:5000/api/maintenance/${requestId}`, {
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
                setError('');
                fetchRequests(); // Reload lists
            } else {
                setError(data.message || 'Failed to update status.');
            }
        } catch (err) {
            setError('Error updating ticket status.');
        }
    };

    const formatDate = (isoString) => {
        if (!isoString) return '';
        const d = new Date(isoString);
        return d.toLocaleDateString('en-IN') + ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="animate-fade-in" style={styles.layout}>
            {/* Form Column (Only visible to tenants) */}
            {!isOwner && (
                <div style={styles.formCol}>
                    <div className="form-card" style={{ width: '100%', maxWidth: 'none' }}>
                        <h3 style={styles.formTitle}>Submit Maintenance Ticket</h3>
                        <p style={styles.formSubtitle}>Report repairs or utilities issues in your property</p>

                        {error && <div className="text-danger" style={styles.banner}>{error}</div>}
                        {success && <div className="text-success" style={styles.banner}>{success}</div>}

                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="form-label">Describe the Issue</label>
                                <textarea
                                    className="form-input"
                                    style={{ height: '140px', resize: 'none' }}
                                    placeholder="Explain the problem in detail (e.g. Kitchen tap is leaking, geyser not working...)"
                                    value={description}
                                    onChange={(e) => {
                                        setDescription(e.target.value);
                                        setError('');
                                        setSuccess('');
                                    }}
                                    required
                                />
                            </div>

                            <button type="submit" className="btn btn-primary btn-full" style={{ marginTop: '1rem' }}>
                                File Maintenance Request
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* List Column */}
            <div style={isOwner ? styles.fullCol : styles.listCol}>
                <div style={styles.listHeader}>
                    <h3 style={styles.listTitle}>
                        {isOwner ? 'Property Maintenance Requests' : 'My Support Tickets'} ({requests.length})
                    </h3>
                    {isOwner && error && <div className="text-danger" style={{ fontSize: '0.85rem' }}>{error}</div>}
                    {isOwner && success && <div className="text-success" style={{ fontSize: '0.85rem' }}>{success}</div>}
                </div>

                {loading ? (
                    <p>Loading tickets...</p>
                ) : requests.length === 0 ? (
                    <div style={styles.emptyState}>
                        <p style={{ color: '#94a3b8' }}>No maintenance requests logged.</p>
                    </div>
                ) : (
                    <div style={styles.ticketList}>
                        {requests.map((req) => (
                            <div key={req.request_id} style={styles.ticketCard}>
                                <div style={styles.cardHeader}>
                                    <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                                        Ticket #{req.request_id} • {formatDate(req.submitted_at)}
                                    </span>
                                    <StatusBadge status={req.status} />
                                </div>
                                
                                <p style={styles.ticketDesc}>{req.description}</p>
                                
                                <div style={styles.cardMeta}>
                                    <p style={styles.propTitle}>
                                        🏢 <strong>{req.property_title}</strong>
                                    </p>
                                    {isOwner && (
                                        <p style={styles.tenantName}>
                                            Occupant: <strong>{req.tenant_name}</strong>
                                        </p>
                                    )}
                                </div>

                                {/* Status actions */}
                                <div style={styles.actionsBar}>
                                    <span style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '600' }}>
                                        Change Status:
                                    </span>
                                    <div style={styles.statusButtons}>
                                        <button 
                                            className="btn btn-secondary" 
                                            style={styles.actionBtn}
                                            onClick={() => handleStatusChange(req.request_id, 'Pending')}
                                            disabled={req.status === 'Pending'}
                                        >
                                            Pending
                                        </button>
                                        <button 
                                            className="btn btn-secondary" 
                                            style={styles.actionBtn}
                                            onClick={() => handleStatusChange(req.request_id, 'In Progress')}
                                            disabled={req.status === 'In Progress'}
                                        >
                                            In Progress
                                        </button>
                                        <button 
                                            className="btn btn-secondary" 
                                            style={styles.actionBtn}
                                            onClick={() => handleStatusChange(req.request_id, 'Resolved')}
                                            disabled={req.status === 'Resolved'}
                                        >
                                            Resolved
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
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
    fullCol: {
        flex: '1 1 100%',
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
    listHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.25rem',
        flexWrap: 'wrap',
        gap: '1rem',
    },
    listTitle: {
        fontSize: '1.4rem',
        fontWeight: '800',
        color: '#f8fafc',
    },
    ticketList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem',
    },
    ticketCard: {
        background: 'rgba(19, 26, 44, 0.4)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '12px',
        padding: '1.5rem',
    },
    cardHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1rem',
    },
    ticketDesc: {
        fontSize: '0.95rem',
        color: '#f8fafc',
        lineHeight: 1.6,
        marginBottom: '1.25rem',
        background: 'rgba(0,0,0,0.2)',
        padding: '0.75rem 1rem',
        borderRadius: '8px',
    },
    cardMeta: {
        display: 'flex',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        fontSize: '0.85rem',
        color: '#94a3b8',
        paddingBottom: '1rem',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
        marginBottom: '1rem',
    },
    propTitle: {
        marginRight: '1rem',
    },
    actionsBar: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '0.75rem',
    },
    statusButtons: {
        display: 'flex',
        gap: '0.5rem',
    },
    actionBtn: {
        padding: '0.35rem 0.75rem',
        fontSize: '0.75rem',
        fontWeight: '600',
    },
    emptyState: {
        background: 'rgba(19, 26, 44, 0.2)',
        border: '1px dotted rgba(255, 255, 255, 0.1)',
        borderRadius: '12px',
        padding: '3rem',
        textAlign: 'center',
    }
};

export default MaintenancePage;
