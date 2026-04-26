import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, User, Key, Loader2, Shield, Sprout } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';

const AdminSignup: React.FC = () => {
    const { adminSignup, isLoading } = useAdminAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', secretKey: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');

    const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [field]: e.target.value }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!form.name || !form.email || !form.password || !form.secretKey) { setError('All fields are required.'); return; }
        if (form.password !== form.confirmPassword) { setError('Passwords do not match.'); return; }
        if (form.password.length < 6) { setError('Password must be at least 6 characters.'); return; }
        const success = await adminSignup({ name: form.name, email: form.email, password: form.password, secretKey: form.secretKey });
        if (success) {
            navigate('/admin/dashboard');
        } else {
            setError('Invalid admin secret key. Contact your system administrator.');
        }
    };

    const fields = [
        { label: 'Full Name', field: 'name', type: 'text', placeholder: 'Admin Name', icon: User },
        { label: 'Email Address', field: 'email', type: 'email', placeholder: 'admin@cropconnect.ai', icon: Mail },
        { label: 'Password', field: 'password', type: showPassword ? 'text' : 'password', placeholder: '••••••••', icon: Lock },
        { label: 'Confirm Password', field: 'confirmPassword', type: showPassword ? 'text' : 'password', placeholder: '••••••••', icon: Lock },
        { label: 'Admin Secret Key', field: 'secretKey', type: 'password', placeholder: 'Enter secret key', icon: Key },
    ];

    return (
        <div className="min-h-screen bg-[#0a0f1a] flex flex-col items-center justify-center p-4 relative overflow-hidden">
            <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-green-600/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                    <Sprout size={24} className="text-white" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-white">CropConnect AI</h1>
                    <p className="text-emerald-400 text-sm font-medium">Admin Registration</p>
                </div>
            </div>

            <div className="w-full max-w-md bg-[#111827] border border-white/10 rounded-3xl p-8 shadow-2xl">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                        <Shield size={20} className="text-emerald-400" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white">Create Admin Account</h2>
                        <p className="text-gray-400 text-sm">Requires admin secret key</p>
                    </div>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">{error}</div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {fields.map(({ label, field, type, placeholder, icon: Icon }) => (
                        <div key={field}>
                            <label className="text-sm font-medium text-gray-300 mb-2 block">{label}</label>
                            <div className="relative">
                                <Icon className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                                <input
                                    type={type}
                                    value={form[field as keyof typeof form]}
                                    onChange={set(field)}
                                    placeholder={placeholder}
                                    className="w-full bg-[#1a2332] border border-white/10 rounded-xl pl-11 pr-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/30 transition-all"
                                />
                                {(field === 'password' || field === 'confirmPassword') && (
                                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white font-semibold py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-60 mt-2"
                    >
                        {isLoading ? <><Loader2 size={18} className="animate-spin" /> Creating Account...</> : '🛡️ Create Admin Account'}
                    </button>
                </form>

                <p className="text-center mt-6 text-gray-500 text-sm">
                    Already have an account?{' '}
                    <Link to="/admin/login" className="text-emerald-400 hover:text-emerald-300 font-medium transition-colors">Login here</Link>
                </p>

                <div className="mt-4 p-3 bg-yellow-500/5 border border-yellow-500/20 rounded-xl">
                    <p className="text-xs text-yellow-500/70 text-center">Demo secret key: CROPCONNECT_ADMIN_2024</p>
                </div>
            </div>
        </div>
    );
};

export default AdminSignup;
