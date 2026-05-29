// File Path: rpms/frontend/src/pages/LoginPage.jsx

import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const LoginPage = () => {
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
        setError(''); // Clear error on edit
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const { email, password } = formData;

        if (!email || !password) {
            setError('Please provide both email and password.');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch('http://localhost:5000/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Login failed.');
            }

            // Save credentials
            login(data.token, data.user);

            // Redirect based on role
            if (data.user.role === 'owner') {
                navigate('/owner-dashboard');
            } else {
                navigate('/tenant-dashboard');
            }

        } catch (err) {
            setError(err.message || 'An error occurred during login.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-wrapper animate-fade-in">
            <div className="form-card">
                <h2 style={styles.formTitle}>Welcome Back</h2>
                <p style={styles.formSubtitle}>Log in to manage your property operations</p>

                {error && (
                    <div style={styles.errorBanner}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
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

                    <button 
                        type="submit" 
                        className="btn btn-primary btn-full"
                        disabled={loading}
                        style={{ marginTop: '1rem' }}
                    >
                        {loading ? 'Logging In...' : 'Log In'}
                    </button>
                </form>

                <p style={styles.redirectText}>
                    Don't have an account? <Link to="/register" style={styles.redirectLink}>Register Here</Link>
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

export default LoginPage;
