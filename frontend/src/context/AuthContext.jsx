// File Path: rpms/frontend/src/context/AuthContext.jsx

import React, { createContext, useState, useEffect } from 'react';

// Create the Context object
export const AuthContext = createContext();

// Create the Provider component
export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);

    // Load credentials from localStorage on initial boot
    useEffect(() => {
        const storedToken = localStorage.getItem('rpms_token');
        const storedUser = localStorage.getItem('rpms_user');

        if (storedToken && storedUser) {
            try {
                setToken(storedToken);
                setUser(JSON.parse(storedUser));
            } catch (error) {
                console.error("Error reading session from local storage:", error);
                // Clear corrupted localStorage
                localStorage.removeItem('rpms_token');
                localStorage.removeItem('rpms_user');
            }
        }
        setLoading(false);
    }, []);

    /**
     * Authenticates the user session
     * @param {string} userToken - Signed JWT token
     * @param {object} userData - Decoded User details (id, name, email, role)
     */
    const login = (userToken, userData) => {
        setToken(userToken);
        setUser(userData);
        localStorage.setItem('rpms_token', userToken);
        localStorage.setItem('rpms_user', JSON.stringify(userData));
    };

    /**
     * Clears user session and logs out
     */
    const logout = () => {
        setToken(null);
        setUser(null);
        localStorage.removeItem('rpms_token');
        localStorage.removeItem('rpms_user');
    };

    return (
        <AuthContext.Provider value={{ user, token, isAuthenticated: !!token, loading, login, logout }}>
            {!loading && children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
