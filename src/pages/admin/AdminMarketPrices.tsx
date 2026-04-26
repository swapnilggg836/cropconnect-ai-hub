import React, { useState, useEffect } from 'react';
import { adminApi } from '@/services/adminApi';
import { Plus, TrendingUp, TrendingDown, Edit2, X, Check } from 'lucide-react';

const AdminMarketPrices: React.FC = () => {
    const [prices, setPrices] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editPrice, setEditPrice] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [toast, setToast] = useState('');
    const [newPrice, setNewPrice] = useState({ commodity: '', market: '', price: '', unit: 'per quintal' });

    useEffect(() => {
        adminApi.getMarketPrices().then(data => { setPrices(data || []); setLoading(false); });
    }, []);

    const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

    const handleUpdate = (id: string) => {
        setPrices(prev => prev.map(p => p.id === id ? { ...p, price: Number(editPrice) } : p));
        setEditingId(null);
        showToast('Price updated successfully!');
    };

    const handleAdd = () => {
        if (!newPrice.commodity || !newPrice.market || !newPrice.price) return;
        const entry = { id: `mp${Date.now()}`, ...newPrice, price: Number(newPrice.price), change: 0, changePercent: 0, date: new Date().toISOString().split('T')[0] };
        setPrices(prev => [entry, ...prev]);
        setNewPrice({ commodity: '', market: '', price: '', unit: 'per quintal' });
        setShowAddModal(false);
        showToast('Market price added!');
    };

    const gainers = prices.filter(p => p.changePercent > 0).sort((a, b) => b.changePercent - a.changePercent).slice(0, 3);
    const losers = prices.filter(p => p.changePercent < 0).sort((a, b) => a.changePercent - b.changePercent).slice(0, 3);

    return (
        <div className="space-y-5">
            {toast && <div className="fixed top-4 right-4 z-50 bg-emerald-500 text-white px-4 py-2 rounded-xl shadow-lg text-sm">✓ {toast}</div>}

            {/* Top Gainers / Losers */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-[#111827] border border-white/10 rounded-2xl p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <TrendingUp size={18} className="text-emerald-400" />
                        <h3 className="text-white font-semibold">🏆 Top Gainers</h3>
                    </div>
                    <div className="space-y-3">
                        {gainers.map((p, i) => (
                            <div key={p.id} className="flex items-center justify-between p-3 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                                <div>
                                    <p className="text-white font-medium text-sm">{p.commodity}</p>
                                    <p className="text-gray-400 text-xs">{p.market}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-white font-semibold text-sm">₹{p.price}</p>
                                    <p className="text-emerald-400 text-xs">+{p.changePercent.toFixed(2)}%</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-[#111827] border border-white/10 rounded-2xl p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <TrendingDown size={18} className="text-red-400" />
                        <h3 className="text-white font-semibold">📉 Top Losers</h3>
                    </div>
                    <div className="space-y-3">
                        {losers.map((p, i) => (
                            <div key={p.id} className="flex items-center justify-between p-3 bg-red-500/5 border border-red-500/20 rounded-xl">
                                <div>
                                    <p className="text-white font-medium text-sm">{p.commodity}</p>
                                    <p className="text-gray-400 text-xs">{p.market}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-white font-semibold text-sm">₹{p.price}</p>
                                    <p className="text-red-400 text-xs">{p.changePercent.toFixed(2)}%</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Price Table */}
            <div className="bg-[#111827] border border-white/10 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-white/10 flex items-center justify-between">
                    <h3 className="text-white font-semibold">Market Prices ({prices.length})</h3>
                    <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-3 py-2 rounded-xl text-sm font-medium transition-colors">
                        <Plus size={14} /> Add Price
                    </button>
                </div>
                {loading ? (
                    <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-white/5">
                                    {['Commodity', 'Market', 'Price', 'Change', 'Unit', 'Date', 'Action'].map(h => (
                                        <th key={h} className="text-left text-gray-500 text-xs font-medium px-4 py-3 uppercase tracking-wider">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {prices.map(p => (
                                    <tr key={p.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                                        <td className="px-4 py-3 text-white font-medium text-sm">{p.commodity}</td>
                                        <td className="px-4 py-3 text-gray-400 text-sm">{p.market}</td>
                                        <td className="px-4 py-3">
                                            {editingId === p.id ? (
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        value={editPrice}
                                                        onChange={e => setEditPrice(e.target.value)}
                                                        className="w-24 bg-white/10 border border-emerald-500/50 rounded-lg px-2 py-1 text-white text-sm focus:outline-none"
                                                        autoFocus
                                                    />
                                                    <button onClick={() => handleUpdate(p.id)} className="text-emerald-400 hover:text-emerald-300"><Check size={14} /></button>
                                                    <button onClick={() => setEditingId(null)} className="text-gray-400 hover:text-white"><X size={14} /></button>
                                                </div>
                                            ) : (
                                                <span className="text-white font-semibold text-sm">₹{p.price}</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`flex items-center gap-1 text-xs font-medium ${p.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                {p.change >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                                                {p.change >= 0 ? '+' : ''}{p.change} ({p.changePercent.toFixed(2)}%)
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-gray-400 text-sm">{p.unit}</td>
                                        <td className="px-4 py-3 text-gray-400 text-xs">{p.date}</td>
                                        <td className="px-4 py-3">
                                            <button onClick={() => { setEditingId(p.id); setEditPrice(String(p.price)); }} className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors">
                                                <Edit2 size={14} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-[#111827] border border-white/10 rounded-2xl p-6 w-full max-w-md">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="text-white font-semibold text-lg">Add Market Price</h3>
                            <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-white"><X size={20} /></button>
                        </div>
                        <div className="space-y-4">
                            {[
                                { label: 'Commodity', field: 'commodity', placeholder: 'e.g. Wheat' },
                                { label: 'Market', field: 'market', placeholder: 'e.g. Delhi APMC' },
                                { label: 'Price (₹)', field: 'price', placeholder: 'e.g. 2250' },
                            ].map(({ label, field, placeholder }) => (
                                <div key={field}>
                                    <label className="text-gray-400 text-sm mb-1 block">{label}</label>
                                    <input value={newPrice[field as keyof typeof newPrice]} onChange={e => setNewPrice(f => ({ ...f, [field]: e.target.value }))} placeholder={placeholder} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50" />
                                </div>
                            ))}
                            <div>
                                <label className="text-gray-400 text-sm mb-1 block">Unit</label>
                                <select value={newPrice.unit} onChange={e => setNewPrice(f => ({ ...f, unit: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none">
                                    {['per quintal', 'per kg', 'per ton'].map(u => <option key={u} value={u} className="bg-gray-900">{u}</option>)}
                                </select>
                            </div>
                            <button onClick={handleAdd} className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-medium py-2.5 rounded-xl transition-colors">Add Price</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminMarketPrices;
