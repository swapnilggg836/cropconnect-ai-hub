import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { API_CONFIG } from '../services/api';

export interface AdminUser {
    id: string;
    name: string;
    email: string;
    role: 'admin' | 'superadmin';
    avatar: string | null;
}

interface AdminAuthContextType {
    admin: AdminUser | null;
    isAdminAuthenticated: boolean;
    isLoading: boolean;
    adminLogin: (email: string, password: string) => Promise<boolean>;
    adminSignup: (data: { name: string; email: string; password: string; secretKey: string }) => Promise<boolean>;
    adminLogout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

const ADMIN_SECRET = 'CROPCONNECT_ADMIN_2024';

const mockAdmin: AdminUser = {
    id: 'admin_001',
    name: 'Super Admin',
    email: 'admin@cropconnect.ai',
    role: 'superadmin',
    avatar: null,
};

export const AdminAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [admin, setAdmin] = useState<AdminUser | null>(() => {
        const stored = localStorage.getItem('cropconnect_admin');
        return stored ? JSON.parse(stored) : null;
    });
    const [isLoading, setIsLoading] = useState(false);

    const adminLogin = useCallback(async (email: string, password: string): Promise<boolean> => {
        setIsLoading(true);
        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}/admin/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            if (response.ok) {
                const data = await response.json();
                setAdmin(data.admin);
                localStorage.setItem('cropconnect_admin', JSON.stringify(data.admin));
                localStorage.setItem('cropconnect_admin_token', data.token);
                return true;
            }
            // API returned non-OK (404/401) — fall through to mock
        } catch {
            // Network error — fall through to mock
        }

        // Mock fallback: works when backend has no /admin/login endpoint
        if (email === 'admin@cropconnect.ai' && password === 'admin123') {
            setAdmin(mockAdmin);
            localStorage.setItem('cropconnect_admin', JSON.stringify(mockAdmin));
            localStorage.setItem('cropconnect_admin_token', 'mock_admin_token_2024');
            setIsLoading(false);
            return true;
        }

        setIsLoading(false);
        return false;
    }, []);

    const adminSignup = useCallback(async (data: { name: string; email: string; password: string; secretKey: string }): Promise<boolean> => {
        setIsLoading(true);

        // Always validate secret key first, before any API call
        if (data.secretKey !== ADMIN_SECRET) {
            setIsLoading(false);
            return false;
        }

        try {
            const response = await fetch(`${API_CONFIG.BASE_URL}/admin/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (response.ok) {
                const result = await response.json();
                setAdmin(result.admin);
                localStorage.setItem('cropconnect_admin', JSON.stringify(result.admin));
                localStorage.setItem('cropconnect_admin_token', result.token);
                setIsLoading(false);
                return true;
            }
            // API returned non-OK — fall through to mock
        } catch {
            // Network error — fall through to mock
        }

        // Mock fallback: create account locally when backend has no /admin/signup
        const newAdmin: AdminUser = { id: `admin_${Date.now()}`, name: data.name, email: data.email, role: 'admin', avatar: null };
        setAdmin(newAdmin);
        localStorage.setItem('cropconnect_admin', JSON.stringify(newAdmin));
        localStorage.setItem('cropconnect_admin_token', 'mock_admin_token_2024');
        setIsLoading(false);
        return true;
    }, []);

    const adminLogout = useCallback(() => {
        setAdmin(null);
        localStorage.removeItem('cropconnect_admin');
        localStorage.removeItem('cropconnect_admin_token');
    }, []);

    return (
        <AdminAuthContext.Provider value={{ admin, isAdminAuthenticated: !!admin, isLoading, adminLogin, adminSignup, adminLogout }}>
            {children}
        </AdminAuthContext.Provider>
    );
};

export const useAdminAuth = (): AdminAuthContextType => {
    const context = useContext(AdminAuthContext);
    if (!context) throw new Error('useAdminAuth must be used within AdminAuthProvider');
    return context;
};
