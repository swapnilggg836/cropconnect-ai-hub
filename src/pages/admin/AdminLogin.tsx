import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, Loader2, Shield, Sprout } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

const AdminLogin: React.FC = () => {
    const { adminLogin, isLoading } = useAdminAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!email || !password) { setError('Please fill in all fields.'); return; }
        const success = await adminLogin(email, password);
        if (success) {
            navigate('/admin/dashboard');
        } else {
            setError('Invalid admin credentials. Try admin@cropconnect.ai / admin123');
        }
    };

    return (
        <div className="min-h-screen bg-[#0a0f1a] flex flex-col items-center justify-center p-4 relative overflow-hidden">
            {/* Background glows */}
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-green-600/10 rounded-full blur-3xl pointer-events-none" />

            {/* Logo */}
            <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                    <Sprout size={24} className="text-white" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-white">CropConnect AI</h1>
                    <p className="text-emerald-400 text-sm font-medium">Admin Control Panel</p>
                </div>
            </div>

            {/* Card */}
            <div className="w-full max-w-md bg-[#111827] border border-white/10 rounded-3xl p-8 shadow-2xl">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                        <Shield size={20} className="text-emerald-400" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white">Admin Login</h2>
                        <p className="text-gray-400 text-sm">Secure access to admin panel</p>
                    </div>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="text-sm font-medium text-gray-300 mb-2 block">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                            <input
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="admin@cropconnect.ai"
                                className="w-full bg-[#1a2332] border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/30 transition-all"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="text-sm font-medium text-gray-300 mb-2 block">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full bg-[#1a2332] border border-white/10 rounded-xl pl-11 pr-12 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/30 transition-all"
                            />
                            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white font-semibold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-60"
                    >
                        {isLoading ? <><Loader2 size={18} className="animate-spin" /> Authenticating...</> : '🔐 Login to Admin Panel'}
                    </button>
                </form>

                <p className="text-center mt-6 text-gray-500 text-sm">
                    New admin?{' '}
                    <Link to="/admin/signup" className="text-emerald-400 hover:text-emerald-300 font-medium transition-colors">
                        Register here
                    </Link>
                </p>

                <div className="mt-4 p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                    <p className="text-xs text-gray-500 text-center">Demo: admin@cropconnect.ai / admin123</p>
                </div>
            </div>

            <p className="mt-6 text-gray-600 text-sm">
                <Link to="/" className="hover:text-gray-400 transition-colors">← Back to main site</Link>
            </p>
        </div>
    );
};

export default AdminLogin;
