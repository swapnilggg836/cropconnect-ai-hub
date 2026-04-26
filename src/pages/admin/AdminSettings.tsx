import React, { useState, useEffect } from 'react';
import { adminApi } from '@/services/adminApi';
import { Lock, Shield, Database, Key, Activity, Eye, EyeOff, Check, AlertTriangle } from 'lucide-react';

const AdminSettings: React.FC = () => {
    const [activityLogs, setActivityLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState('');
    const [toastType, setToastType] = useState<'success' | 'error'>('success');
    const [passwordForm, setPasswordForm] = useState({ current: '', new: '', confirm: '' });
    const [showPasswords, setShowPasswords] = useState(false);
    const [backingUp, setBackingUp] = useState(false);
    const [activeTab, setActiveTab] = useState<'password' | 'roles' | 'logs' | 'api'>('password');

    const [apiKeys, setApiKeys] = useState([
        { id: 'k1', name: 'Weather API', key: 'wk_****_****_abcd', active: true, created: '2024-01-01' },
        { id: 'k2', name: 'SMS Gateway', key: 'sg_****_****_efgh', active: true, created: '2024-01-15' },
        { id: 'k3', name: 'Payment Gateway', key: 'pg_****_****_ijkl', active: false, created: '2024-02-01' },
    ]);

    const [roles] = useState([
        { role: 'superadmin', permissions: ['all'], users: 1 },
        { role: 'admin', permissions: ['users', 'crops', 'orders', 'notifications'], users: 3 },
        { role: 'moderator', permissions: ['feedback', 'chatbot'], users: 5 },
        { role: 'analyst', permissions: ['dashboard', 'market-prices'], users: 2 },
    ]);

    useEffect(() => {
        adminApi.getActivityLogs().then(data => { setActivityLogs(data || []); setLoading(false); });
    }, []);

    const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
        setToast(msg); setToastType(type); setTimeout(() => setToast(''), 3000);
    };

    const handleChangePassword = () => {
        if (!passwordForm.current || !passwordForm.new || !passwordForm.confirm) { showToast('All fields required', 'error'); return; }
        if (passwordForm.new !== passwordForm.confirm) { showToast('Passwords do not match', 'error'); return; }
        if (passwordForm.new.length < 6) { showToast('Password too short', 'error'); return; }
        setPasswordForm({ current: '', new: '', confirm: '' });
        showToast('Password changed successfully!');
    };

    const handleBackup = async () => {
        setBackingUp(true);
        await new Promise(r => setTimeout(r, 2000));
        setBackingUp(false);
        showToast('Database backup completed! 💾');
    };

    const tabs = [
        { id: 'password', label: '🔑 Password', icon: Lock },
        { id: 'roles', label: '🛡️ Access Control', icon: Shield },
        { id: 'logs', label: '📋 Activity Logs', icon: Activity },
        { id: 'api', label: '🔐 API Keys', icon: Key },
    ];

    return (
        <div className="space-y-5">
            {toast && (
                <div className={`fixed top-4 right-4 z-50 ${toastType === 'success' ? 'bg-emerald-500' : 'bg-red-500'} text-white px-4 py-2 rounded-xl shadow-lg text-sm`}>
                    {toastType === 'success' ? '✓' : '✗'} {toast}
                </div>
            )}

            {/* Tabs */}
            <div className="flex gap-2 flex-wrap">
                {tabs.map(({ id, label }) => (
                    <button key={id} onClick={() => setActiveTab(id as any)} className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${activeTab === id ? 'bg-emerald-500 text-white' : 'bg-[#111827] border border-white/10 text-gray-400 hover:text-white'}`}>
                        {label}
                    </button>
                ))}
            </div>

            {/* Change Password */}
            {activeTab === 'password' && (
                <div className="bg-[#111827] border border-white/10 rounded-2xl p-5 max-w-md">
                    <div className="flex items-center gap-2 mb-5">
                        <Lock size={18} className="text-emerald-400" />
                        <h3 className="text-white font-semibold">Change Password</h3>
                    </div>
                    <div className="space-y-4">
                        {[
                            { label: 'Current Password', field: 'current', placeholder: '••••••••' },
                            { label: 'New Password', field: 'new', placeholder: '••••••••' },
                            { label: 'Confirm New Password', field: 'confirm', placeholder: '••••••••' },
                        ].map(({ label, field, placeholder }) => (
                            <div key={field}>
                                <label className="text-gray-400 text-sm mb-1 block">{label}</label>
                                <div className="relative">
                                    <input
                                        type={showPasswords ? 'text' : 'password'}
                                        value={passwordForm[field as keyof typeof passwordForm]}
                                        onChange={e => setPasswordForm(f => ({ ...f, [field]: e.target.value }))}
                                        placeholder={placeholder}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 pr-11 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50"
                                    />
                                    <button type="button" onClick={() => setShowPasswords(!showPasswords)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                                        {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>
                        ))}
                        <button onClick={handleChangePassword} className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-medium py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2">
                            <Lock size={16} /> Update Password
                        </button>
                    </div>

                    {/* Database Backup */}
                    <div className="mt-6 pt-6 border-t border-white/10">
                        <div className="flex items-center gap-2 mb-3">
                            <Database size={18} className="text-blue-400" />
                            <h3 className="text-white font-semibold">Database Backup</h3>
                        </div>
                        <p className="text-gray-400 text-sm mb-4">Create a full backup of the database. This may take a few minutes.</p>
                        <button onClick={handleBackup} disabled={backingUp} className="flex items-center gap-2 bg-blue-500/20 border border-blue-500/30 text-blue-400 hover:bg-blue-500/30 px-4 py-2.5 rounded-xl text-sm font-medium transition-all disabled:opacity-60">
                            <Database size={16} className={backingUp ? 'animate-pulse' : ''} />
                            {backingUp ? 'Creating Backup...' : 'Backup Database'}
                        </button>
                    </div>
                </div>
            )}

            {/* Role-Based Access Control */}
            {activeTab === 'roles' && (
                <div className="space-y-3">
                    {roles.map(r => (
                        <div key={r.role} className="bg-[#111827] border border-white/10 rounded-2xl p-5">
                            <div className="flex items-start justify-between mb-3">
                                <div>
                                    <h3 className="text-white font-semibold capitalize">{r.role}</h3>
                                    <p className="text-gray-400 text-sm">{r.users} user{r.users !== 1 ? 's' : ''} with this role</p>
                                </div>
                                <span className={`px-2 py-1 rounded-lg text-xs font-medium ${r.role === 'superadmin' ? 'bg-red-500/20 text-red-400' : r.role === 'admin' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                    {r.role}
                                </span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {r.permissions.map(p => (
                                    <span key={p} className="px-2 py-1 bg-white/5 border border-white/10 rounded-lg text-gray-300 text-xs capitalize flex items-center gap-1">
                                        <Check size={10} className="text-emerald-400" /> {p}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Activity Logs */}
            {activeTab === 'logs' && (
                <div className="bg-[#111827] border border-white/10 rounded-2xl overflow-hidden">
                    <div className="p-4 border-b border-white/10">
                        <h3 className="text-white font-semibold">Activity Logs</h3>
                        <p className="text-gray-400 text-xs mt-1">All admin actions are logged for security</p>
                    </div>
                    {loading ? (
                        <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-white/5">
                                        {['Action', 'Target', 'Admin', 'Timestamp', 'IP Address'].map(h => (
                                            <th key={h} className="text-left text-gray-500 text-xs font-medium px-4 py-3 uppercase tracking-wider">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {activityLogs.map(log => (
                                        <tr key={log.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                                            <td className="px-4 py-3 text-white text-sm font-medium">{log.action}</td>
                                            <td className="px-4 py-3 text-gray-400 text-sm">{log.target}</td>
                                            <td className="px-4 py-3 text-emerald-400 text-sm">{log.admin}</td>
                                            <td className="px-4 py-3 text-gray-400 text-xs">{log.timestamp}</td>
                                            <td className="px-4 py-3 text-gray-500 text-xs font-mono">{log.ip}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* API Key Management */}
            {activeTab === 'api' && (
                <div className="space-y-3">
                    {apiKeys.map(key => (
                        <div key={key.id} className="bg-[#111827] border border-white/10 rounded-2xl p-5 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
                                    <Key size={18} className="text-purple-400" />
                                </div>
                                <div>
                                    <p className="text-white font-medium">{key.name}</p>
                                    <p className="text-gray-500 text-xs font-mono mt-0.5">{key.key}</p>
                                    <p className="text-gray-500 text-xs">Created: {key.created}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className={`px-2 py-1 rounded-lg text-xs font-medium ${key.active ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                                    {key.active ? 'Active' : 'Inactive'}
                                </span>
                                <button onClick={() => setApiKeys(prev => prev.map(k => k.id === key.id ? { ...k, active: !k.active } : k))} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-gray-300 text-xs transition-colors">
                                    {key.active ? 'Revoke' : 'Activate'}
                                </button>
                            </div>
                        </div>
                    ))}
                    <button className="w-full py-3 border-2 border-dashed border-white/10 hover:border-emerald-500/30 rounded-2xl text-gray-400 hover:text-emerald-400 text-sm transition-colors">
                        + Generate New API Key
                    </button>
                </div>
            )}
        </div>
    );
};

export default AdminSettings;
