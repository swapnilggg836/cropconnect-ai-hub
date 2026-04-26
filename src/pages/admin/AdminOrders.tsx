import React, { useState, useEffect } from 'react';
import { adminApi } from '@/services/adminApi';
import { CheckCircle, XCircle, FileText, Search, Eye, X } from 'lucide-react';

const statusColors: Record<string, string> = {
    completed: 'bg-green-500/20 text-green-400',
    pending: 'bg-yellow-500/20 text-yellow-400',
    confirmed: 'bg-blue-500/20 text-blue-400',
    cancelled: 'bg-red-500/20 text-red-400',
    in_progress: 'bg-purple-500/20 text-purple-400',
};

const paymentColors: Record<string, string> = {
    paid: 'bg-green-500/20 text-green-400',
    pending: 'bg-yellow-500/20 text-yellow-400',
    refunded: 'bg-blue-500/20 text-blue-400',
};

const typeEmojis: Record<string, string> = {
    crop: '🌾', transport: '🚛', doctor: '👨‍⚕️', shop: '🏪', labor: '👷',
};

const AdminOrders: React.FC = () => {
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [selectedOrder, setSelectedOrder] = useState<any>(null);
    const [toast, setToast] = useState('');

    useEffect(() => {
        adminApi.getOrders().then(data => { setOrders(data || []); setLoading(false); });
    }, []);

    const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

    const filtered = orders.filter(o => {
        const matchStatus = statusFilter === 'all' || o.status === statusFilter;
        const matchType = typeFilter === 'all' || o.type === typeFilter;
        const matchSearch = !search || o.orderNo.toLowerCase().includes(search.toLowerCase()) || o.buyer.toLowerCase().includes(search.toLowerCase());
        return matchStatus && matchType && matchSearch;
    });

    const handleStatusChange = (id: string, status: string) => {
        setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
        setSelectedOrder(null);
        showToast(`Order ${status}!`);
    };

    const stats = [
        { label: 'Total Orders', value: orders.length, color: 'text-white' },
        { label: 'Completed', value: orders.filter(o => o.status === 'completed').length, color: 'text-green-400' },
        { label: 'Pending', value: orders.filter(o => o.status === 'pending').length, color: 'text-yellow-400' },
        { label: 'Revenue', value: `₹${(orders.reduce((a, o) => a + o.amount, 0) / 1000).toFixed(1)}K`, color: 'text-emerald-400' },
    ];

    return (
        <div className="space-y-5">
            {toast && <div className="fixed top-4 right-4 z-50 bg-emerald-500 text-white px-4 py-2 rounded-xl shadow-lg text-sm">✓ {toast}</div>}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((s, i) => (
                    <div key={i} className="bg-[#111827] border border-white/10 rounded-2xl p-4 text-center">
                        <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                        <p className="text-gray-400 text-sm mt-1">{s.label}</p>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="bg-[#111827] border border-white/10 rounded-2xl p-4 flex flex-col lg:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by order no or buyer..." className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50" />
                </div>
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-gray-300 text-sm focus:outline-none">
                    {['all', 'pending', 'confirmed', 'in_progress', 'completed', 'cancelled'].map(s => <option key={s} value={s} className="bg-gray-900">{s === 'all' ? 'All Status' : s.replace('_', ' ')}</option>)}
                </select>
                <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-gray-300 text-sm focus:outline-none">
                    {['all', 'crop', 'transport', 'doctor', 'shop', 'labor'].map(t => <option key={t} value={t} className="bg-gray-900">{t === 'all' ? 'All Types' : t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                </select>
            </div>

            {/* Table */}
            <div className="bg-[#111827] border border-white/10 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-white/10">
                    <h3 className="text-white font-semibold">Orders ({filtered.length})</h3>
                </div>
                {loading ? (
                    <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-white/5">
                                    {['Order', 'Type', 'Buyer', 'Seller', 'Item', 'Amount', 'Status', 'Payment', 'Actions'].map(h => (
                                        <th key={h} className="text-left text-gray-500 text-xs font-medium px-4 py-3 uppercase tracking-wider">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(order => (
                                    <tr key={order.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                                        <td className="px-4 py-3 text-white text-sm font-mono">{order.orderNo}</td>
                                        <td className="px-4 py-3 text-lg">{typeEmojis[order.type]}</td>
                                        <td className="px-4 py-3 text-gray-300 text-sm">{order.buyer}</td>
                                        <td className="px-4 py-3 text-gray-300 text-sm">{order.seller}</td>
                                        <td className="px-4 py-3 text-gray-400 text-sm max-w-[120px] truncate">{order.item}</td>
                                        <td className="px-4 py-3 text-emerald-400 font-semibold text-sm">₹{order.amount.toLocaleString()}</td>
                                        <td className="px-4 py-3">
                                            <span className={`px-2 py-1 rounded-lg text-xs font-medium capitalize ${statusColors[order.status]}`}>{order.status.replace('_', ' ')}</span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`px-2 py-1 rounded-lg text-xs font-medium capitalize ${paymentColors[order.paymentStatus]}`}>{order.paymentStatus}</span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex gap-1">
                                                <button onClick={() => setSelectedOrder(order)} className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors"><Eye size={14} /></button>
                                                {order.status === 'pending' && (
                                                    <>
                                                        <button onClick={() => handleStatusChange(order.id, 'confirmed')} className="p-1.5 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors"><CheckCircle size={14} /></button>
                                                        <button onClick={() => handleStatusChange(order.id, 'cancelled')} className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"><XCircle size={14} /></button>
                                                    </>
                                                )}
                                                <button className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 hover:bg-purple-500/20 transition-colors" title="Generate Invoice"><FileText size={14} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {filtered.length === 0 && <div className="text-center py-12 text-gray-500">No orders found</div>}
                    </div>
                )}
            </div>

            {/* Order Detail Modal */}
            {selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-[#111827] border border-white/10 rounded-2xl p-6 w-full max-w-md">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="text-white font-semibold text-lg">Order Details</h3>
                            <button onClick={() => setSelectedOrder(null)} className="text-gray-400 hover:text-white"><X size={20} /></button>
                        </div>
                        <div className="space-y-3">
                            {[
                                { label: 'Order No', value: selectedOrder.orderNo },
                                { label: 'Type', value: `${typeEmojis[selectedOrder.type]} ${selectedOrder.type}` },
                                { label: 'Buyer', value: selectedOrder.buyer },
                                { label: 'Seller', value: selectedOrder.seller },
                                { label: 'Item', value: selectedOrder.item },
                                { label: 'Amount', value: `₹${selectedOrder.amount.toLocaleString()}` },
                                { label: 'Status', value: selectedOrder.status },
                                { label: 'Payment', value: selectedOrder.paymentStatus },
                                { label: 'Date', value: selectedOrder.date },
                            ].map(({ label, value }) => (
                                <div key={label} className="flex justify-between py-2 border-b border-white/5">
                                    <span className="text-gray-400 text-sm">{label}</span>
                                    <span className="text-white text-sm capitalize">{value}</span>
                                </div>
                            ))}
                        </div>
                        {selectedOrder.status === 'pending' && (
                            <div className="flex gap-3 mt-5">
                                <button onClick={() => handleStatusChange(selectedOrder.id, 'confirmed')} className="flex-1 bg-green-500/20 border border-green-500/30 text-green-400 hover:bg-green-500/30 py-2.5 rounded-xl text-sm font-medium transition-colors">✓ Confirm</button>
                                <button onClick={() => handleStatusChange(selectedOrder.id, 'cancelled')} className="flex-1 bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 py-2.5 rounded-xl text-sm font-medium transition-colors">✗ Cancel</button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminOrders;
