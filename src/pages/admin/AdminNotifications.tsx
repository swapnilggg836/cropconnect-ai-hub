import React, { useState, useEffect } from 'react';
import { adminApi } from '@/services/adminApi';
import { Send, Bell, CloudRain, TrendingUp, Settings, Clock } from 'lucide-react';

const typeConfig: Record<string, { color: string; icon: string }> = {
    price: { color: 'bg-emerald-500/20 text-emerald-400', icon: '📈' },
    weather: { color: 'bg-blue-500/20 text-blue-400', icon: '🌧️' },
    system: { color: 'bg-purple-500/20 text-purple-400', icon: '⚙️' },
};

const AdminNotifications: React.FC = () => {
    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [toast, setToast] = useState('');
    const [form, setForm] = useState({ title: '', message: '', target: 'all', type: 'system' });

    useEffect(() => {
        adminApi.getNotificationHistory().then(data => { setHistory(data || []); setLoading(false); });
    }, []);

    const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

    const handleSend = async () => {
        if (!form.title || !form.message) return;
        setSending(true);
        await new Promise(r => setTimeout(r, 1000));
        const newNotif = { id: `n${Date.now()}`, ...form, sentAt: new Date().toLocaleString() };
        setHistory(prev => [newNotif, ...prev]);
        setForm({ title: '', message: '', target: 'all', type: 'system' });
        setSending(false);
        showToast('Notification sent successfully! 🎉');
    };

    const quickAlerts = [
        { label: '📈 Price Alert', title: 'Market Price Update', message: 'Wheat prices have increased by 5% in Delhi APMC market today.', type: 'price', target: 'farmer' },
        { label: '🌧️ Weather Alert', title: 'Weather Warning', message: 'Heavy rainfall expected in Punjab and Haryana in next 48 hours. Protect your crops.', type: 'weather', target: 'all' },
        { label: '🚨 Fraud Alert', title: 'Security Alert', message: 'Suspicious activity detected. Please verify your account details.', type: 'system', target: 'all' },
    ];

    return (
        <div className="space-y-5">
            {toast && <div className="fixed top-4 right-4 z-50 bg-emerald-500 text-white px-4 py-2 rounded-xl shadow-lg text-sm">✓ {toast}</div>}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Compose Notification */}
                <div className="bg-[#111827] border border-white/10 rounded-2xl p-5">
                    <div className="flex items-center gap-2 mb-5">
                        <Bell size={18} className="text-emerald-400" />
                        <h3 className="text-white font-semibold">Send Notification</h3>
                    </div>

                    {/* Quick Alerts */}
                    <div className="mb-4">
                        <p className="text-gray-400 text-xs mb-2 uppercase tracking-wider">Quick Alerts</p>
                        <div className="flex gap-2 flex-wrap">
                            {quickAlerts.map((qa, i) => (
                                <button key={i} onClick={() => setForm(f => ({ ...f, title: qa.title, message: qa.message, type: qa.type, target: qa.target }))} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-gray-300 text-xs transition-colors">
                                    {qa.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label className="text-gray-400 text-sm mb-1 block">Notification Title</label>
                            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Market Price Alert" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50" />
                        </div>
                        <div>
                            <label className="text-gray-400 text-sm mb-1 block">Message</label>
                            <textarea value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} placeholder="Enter notification message..." rows={3} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50 resize-none" />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-gray-400 text-sm mb-1 block">Target</label>
                                <select value={form.target} onChange={e => setForm(f => ({ ...f, target: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none">
                                    {[
                                        { value: 'all', label: '👥 All Users' },
                                        { value: 'farmer', label: '🌾 Farmers' },
                                        { value: 'labor', label: '👷 Labor' },
                                        { value: 'doctor', label: '👨‍⚕️ Doctors' },
                                        { value: 'shop', label: '🏪 Shop Owners' },
                                        { value: 'transporter', label: '🚛 Transporters' },
                                    ].map(o => <option key={o.value} value={o.value} className="bg-gray-900">{o.label}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-gray-400 text-sm mb-1 block">Type</label>
                                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none">
                                    {['price', 'weather', 'system'].map(t => <option key={t} value={t} className="bg-gray-900">{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                                </select>
                            </div>
                        </div>
                        <button onClick={handleSend} disabled={sending || !form.title || !form.message} className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-medium py-2.5 rounded-xl transition-colors">
                            {sending ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Sending...</> : <><Send size={16} /> Send Notification</>}
                        </button>
                    </div>
                </div>

                {/* Notification History */}
                <div className="bg-[#111827] border border-white/10 rounded-2xl p-5">
                    <div className="flex items-center gap-2 mb-5">
                        <Clock size={18} className="text-gray-400" />
                        <h3 className="text-white font-semibold">Notification History</h3>
                    </div>
                    {loading ? (
                        <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>
                    ) : (
                        <div className="space-y-3">
                            {history.map(notif => {
                                const tc = typeConfig[notif.type] || typeConfig.system;
                                return (
                                    <div key={notif.id} className="p-4 bg-white/5 rounded-xl hover:bg-white/8 transition-colors">
                                        <div className="flex items-start justify-between gap-2 mb-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-lg">{tc.icon}</span>
                                                <p className="text-white font-medium text-sm">{notif.title}</p>
                                            </div>
                                            <span className={`px-2 py-0.5 rounded-lg text-xs font-medium ${tc.color}`}>{notif.type}</span>
                                        </div>
                                        <p className="text-gray-400 text-sm mb-2">{notif.message}</p>
                                        <div className="flex items-center justify-between text-xs text-gray-500">
                                            <span>→ {notif.target === 'all' ? 'All Users' : notif.target}</span>
                                            <span>{notif.sentAt}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminNotifications;
