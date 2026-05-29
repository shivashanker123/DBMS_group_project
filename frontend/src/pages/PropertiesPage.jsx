// File Path: rpms/frontend/src/pages/PropertiesPage.jsx

import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const PropertiesPage = () => {
    const { token } = useContext(AuthContext);

    // Properties list and form state
    const [properties, setProperties] = useState([]);
    const [formData, setFormData] = useState({
        title: '',
        address: '',
        city: '',
        rent_amount: '',
        num_rooms: '',
        description: ''
    });
    const [isEditing, setIsEditing] = useState(false);
    const [editId, setEditId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Fetch properties
    const fetchProperties = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/properties', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await response.json();
            if (response.ok) {
                setProperties(data.data);
            } else {
                setError(data.message || 'Failed to fetch properties.');
            }
        } catch (err) {
            setError('Error connecting to the server.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProperties();
    }, [token]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError('');
        setSuccess('');
    };

    // Add or Update Property
    const handleSubmit = async (e) => {
        e.preventDefault();
        const { title, address, city, rent_amount, num_rooms, description } = formData;

        if (!title || !address || !city || !rent_amount || !num_rooms) {
            setError('Please fill in all required fields.');
            return;
        }

        const url = isEditing 
            ? `http://localhost:5000/api/properties/${editId}` 
            : 'http://localhost:5000/api/properties';
        const method = isEditing ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    title,
                    address,
                    city,
                    rent_amount: parseFloat(rent_amount),
                    num_rooms: parseInt(num_rooms),
                    description
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Operation failed.');
            }

            setSuccess(data.message);
            setFormData({
                title: '',
                address: '',
                city: '',
                rent_amount: '',
                num_rooms: '',
                description: ''
            });
            setIsEditing(false);
            setEditId(null);
            fetchProperties(); // Refresh properties list

        } catch (err) {
            setError(err.message || 'An error occurred.');
        }
    };

    // Prepare form for editing
    const handleEditClick = (prop) => {
        setFormData({
            title: prop.title,
            address: prop.address,
            city: prop.city,
            rent_amount: prop.rent_amount,
            num_rooms: prop.num_rooms,
            description: prop.description || ''
        });
        setIsEditing(true);
        setEditId(prop.property_id);
        setError('');
        setSuccess('');
    };

    // Delete Property
    const handleDeleteClick = async (id) => {
        if (!window.confirm('Are you sure you want to delete this property? This will cascade-delete all associated tenants, payments, and maintenance requests.')) {
            return;
        }

        try {
            const response = await fetch(`http://localhost:5000/api/properties/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });

            const data = await response.json();

            if (response.ok) {
                setSuccess(data.message);
                fetchProperties(); // Refresh list
            } else {
                setError(data.message || 'Delete failed.');
            }
        } catch (err) {
            setError('Error connecting to the server.');
        }
    };

    const handleCancelEdit = () => {
        setFormData({
            title: '',
            address: '',
            city: '',
            rent_amount: '',
            num_rooms: '',
            description: ''
        });
        setIsEditing(false);
        setEditId(null);
        setError('');
    };

    return (
        <div className="animate-fade-in" style={styles.layout}>
            {/* Form Column */}
            <div style={styles.formCol}>
                <div className="form-card" style={{ width: '100%', maxWidth: 'none' }}>
                    <h3 style={styles.formTitle}>
                        {isEditing ? 'Edit Property Listing' : 'Add New Property'}
                    </h3>
                    <p style={styles.formSubtitle}>Enter the structural and financial parameters</p>

                    {error && <div className="text-danger" style={styles.banner}>{error}</div>}
                    {success && <div className="text-success" style={styles.banner}>{success}</div>}

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label">Property Title</label>
                            <input
                                type="text"
                                name="title"
                                className="form-input"
                                placeholder="e.g. Luxury 2BHK Apartment"
                                value={formData.title}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div style={styles.formRow}>
                            <div className="form-group" style={{ flex: 1 }}>
                                <label className="form-label">City</label>
                                <input
                                    type="text"
                                    name="city"
                                    className="form-input"
                                    placeholder="e.g. Hyderabad"
                                    value={formData.city}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="form-group" style={{ width: '120px' }}>
                                <label className="form-label">No. of Rooms</label>
                                <input
                                    type="number"
                                    name="num_rooms"
                                    className="form-input"
                                    placeholder="2"
                                    value={formData.num_rooms}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Monthly Rent Amount (INR)</label>
                            <input
                                type="number"
                                name="rent_amount"
                                className="form-input"
                                placeholder="e.g. 15000.00"
                                value={formData.rent_amount}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Full Address</label>
                            <textarea
                                name="address"
                                className="form-input"
                                style={{ height: '80px', resize: 'none' }}
                                placeholder="e.g. Flat 302, Gachibowli, Hyderabad"
                                value={formData.address}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Detailed Description</label>
                            <textarea
                                name="description"
                                className="form-input"
                                style={{ height: '80px', resize: 'none' }}
                                placeholder="Optional description of property amenities"
                                value={formData.description}
                                onChange={handleChange}
                            />
                        </div>

                        <div style={styles.btnRow}>
                            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                                {isEditing ? 'Update Property' : 'Publish Property'}
                            </button>
                            {isEditing && (
                                <button type="button" className="btn btn-secondary" onClick={handleCancelEdit}>
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </div>
            </div>

            {/* List Column */}
            <div style={styles.listCol}>
                <h3 style={styles.listTitle}>Active Listings ({properties.length})</h3>
                {loading ? (
                    <p>Loading properties...</p>
                ) : properties.length === 0 ? (
                    <div style={styles.emptyState}>
                        <p style={{ color: '#94a3b8' }}>You have not added any properties yet.</p>
                    </div>
                ) : (
                    <div style={styles.propertiesList}>
                        {properties.map((prop) => (
                            <div key={prop.property_id} style={styles.propertyCard}>
                                <div style={styles.cardHeader}>
                                    <h4 style={styles.propTitle}>{prop.title}</h4>
                                    <span style={styles.propRent}>₹{prop.rent_amount}/mo</span>
                                </div>
                                <p style={styles.propCity}>📍 {prop.city} ({prop.num_rooms} Rooms)</p>
                                <p style={styles.propAddress}>{prop.address}</p>
                                {prop.description && <p style={styles.propDesc}>{prop.description}</p>}
                                
                                <div style={styles.cardActions}>
                                    <button 
                                        className="btn btn-secondary" 
                                        style={styles.cardBtn}
                                        onClick={() => handleEditClick(prop)}
                                    >
                                        Edit
                                    </button>
                                    <button 
                                        className="btn btn-danger" 
                                        style={styles.cardBtn}
                                        onClick={() => handleDeleteClick(prop.property_id)}
                                    >
                                        Delete
                                    </button>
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
    btnRow: {
        display: 'flex',
        gap: '1rem',
        marginTop: '1rem',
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
    propertiesList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem',
    },
    propertyCard: {
        background: 'rgba(19, 26, 44, 0.4)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '12px',
        padding: '1.5rem',
        transition: 'all 0.3s ease',
    },
    cardHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '0.5rem',
    },
    propTitle: {
        fontSize: '1.15rem',
        fontWeight: '700',
        color: '#f8fafc',
    },
    propRent: {
        fontSize: '1.1rem',
        fontWeight: '800',
        color: '#06b6d4',
    },
    propCity: {
        fontSize: '0.85rem',
        fontWeight: '600',
        color: '#94a3b8',
        marginBottom: '0.5rem',
    },
    propAddress: {
        fontSize: '0.9rem',
        color: '#64748b',
        marginBottom: '0.75rem',
    },
    propDesc: {
        fontSize: '0.875rem',
        color: '#94a3b8',
        background: 'rgba(255,255,255,0.02)',
        padding: '0.5rem 0.75rem',
        borderRadius: '6px',
        marginBottom: '1rem',
    },
    cardActions: {
        display: 'flex',
        gap: '0.75rem',
    },
    cardBtn: {
        padding: '0.4rem 1rem',
        fontSize: '0.85rem',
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

export default PropertiesPage;
