// File Path: rpms/frontend/src/pages/RegisterPage.jsx

import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const RegisterPage = () => {
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'tenant' // Default role
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError(''); // Reset error
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const { name, email, password, role } = formData;

        if (!name || !email || !password || !role) {
            setError('Please fill in all the required fields.');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch('http://localhost:5000/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, email, password, role }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Registration failed.');
            }

            // Save token and user context
            login(data.token, data.user);

            // Redirect based on role
            if (data.user.role === 'owner') {
                navigate('/owner-dashboard');
            } else {
                navigate('/tenant-dashboard');
            }

        } catch (err) {
            setError(err.message || 'An error occurred during registration.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-wrapper animate-fade-in">
            <div className="form-card">
                <h2 style={styles.formTitle}>Create an Account</h2>
                <p style={styles.formSubtitle}>Join RPMS to manage your leasing transactions</p>

                {error && (
                    <div style={styles.errorBanner}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label" htmlFor="name">Full Name</label>
                        <input
                            type="text"
                            name="name"
                            id="name"
                            className="form-input"
                            placeholder="e.g. Shiva Shanker"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="email">Email Address</label>
                        <input
                            type="email"
                            name="email"
                            id="email"
                            className="form-input"
                            placeholder="e.g. shiva@jntuh.edu"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="password">Password</label>
                        <input
                            type="password"
                            name="password"
                            id="password"
                            className="form-input"
                            placeholder="••••••••"
                            value={formData.password}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="role">I am a...</label>
                        <select
                            name="role"
                            id="role"
                            className="form-select"
                            value={formData.role}
                            onChange={handleChange}
                            required
                        >
                            <option value="tenant">Tenant (Looking for property)</option>
                            <option value="owner">Owner (Manage property listings)</option>
                        </select>
                    </div>

                    <button 
                        type="submit" 
                        className="btn btn-primary btn-full"
                        disabled={loading}
                        style={{ marginTop: '1rem' }}
                    >
                        {loading ? 'Registering...' : 'Register'}
                    </button>
                </form>

                <p style={styles.redirectText}>
                    Already have an account? <Link to="/login" style={styles.redirectLink}>Log In</Link>
                </p>
            </div>
        </div>
    );
};

const styles = {
    formTitle: {
        fontSize: '1.75rem',
        fontWeight: '800',
        color: '#f8fafc',
        marginBottom: '0.25rem',
    },
    formSubtitle: {
        fontSize: '0.9rem',
        color: '#94a3b8',
        marginBottom: '2rem',
    },
    errorBanner: {
        background: 'rgba(239, 68, 68, 0.15)',
        border: '1px solid rgba(239, 68, 68, 0.3)',
        color: '#ef4444',
        padding: '0.75rem 1rem',
        borderRadius: '8px',
        fontSize: '0.875rem',
        fontWeight: '600',
        marginBottom: '1.5rem',
    },
    redirectText: {
        fontSize: '0.9rem',
        color: '#94a3b8',
        textAlign: 'center',
        marginTop: '1.75rem',
    },
    redirectLink: {
        color: '#4f46e5',
        fontWeight: '700',
        textDecoration: 'underline',
    }
};

export default RegisterPage;
