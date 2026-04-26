import React, { useState, useEffect } from 'react';
import { adminApi } from '@/services/adminApi';
import { Plus, Star, CheckCircle, XCircle, Trash2, X, Search } from 'lucide-react';

const statusColors: Record<string, string> = {
    approved: 'bg-green-500/20 text-green-400',
    pending: 'bg-yellow-500/20 text-yellow-400',
    rejected: 'bg-red-500/20 text-red-400',
};

const AdminCrops: React.FC = () => {
    const [crops, setCrops] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [showAddModal, setShowAddModal] = useState(false);
    const [toast, setToast] = useState('');
    const [newCrop, setNewCrop] = useState({ name: '', category: '', price: '', quantity: '', location: '', image: '🌾' });

    useEffect(() => {
        adminApi.getCrops().then(data => { setCrops(data || []); setLoading(false); });
    }, []);

    const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

    const filtered = crops.filter(c => {
        const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.farmer.toLowerCase().includes(search.toLowerCase());
        const matchStatus = statusFilter === 'all' || c.status === statusFilter;
        return matchSearch && matchStatus;
    });

    const handleApprove = (id: string) => { setCrops(prev => prev.map(c => c.id === id ? { ...c, status: 'approved' } : c)); showToast('Crop listing approved!'); };
    const handleReject = (id: string) => { setCrops(prev => prev.map(c => c.id === id ? { ...c, status: 'rejected' } : c)); showToast('Crop listing rejected.'); };
    const handleDelete = (id: string) => { setCrops(prev => prev.filter(c => c.id !== id)); showToast('Crop deleted.'); };
    const handleToggleFeatured = (id: string) => { setCrops(prev => prev.map(c => c.id === id ? { ...c, featured: !c.featured } : c)); showToast('Featured status updated!'); };

    const handleAddCrop = () => {
        if (!newCrop.name || !newCrop.category || !newCrop.price) return;
        const crop = { id: `c${Date.now()}`, ...newCrop, farmer: 'Admin', status: 'approved', featured: false, listedDate: new Date().toISOString().split('T')[0] };
        setCrops(prev => [crop, ...prev]);
        setNewCrop({ name: '', category: '', price: '', quantity: '', location: '', image: '🌾' });
        setShowAddModal(false);
        showToast('Crop added successfully!');
    };

    const emojis = ['🌾', '🍚', '🍅', '🌿', '🎋', '🥕', '🧅', '🌽', '🫘', '🍋'];

    return (
        <div className="space-y-5">
            {toast && <div className="fixed top-4 right-4 z-50 bg-emerald-500 text-white px-4 py-2 rounded-xl shadow-lg text-sm">✓ {toast}</div>}

            {/* Header */}
            <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search crops or farmers..." className="w-full bg-[#111827] border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50" />
                </div>
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="bg-[#111827] border border-white/10 rounded-xl px-3 py-2.5 text-gray-300 text-sm focus:outline-none">
                    {['all', 'approved', 'pending', 'rejected'].map(s => <option key={s} value={s} className="bg-gray-900">{s === 'all' ? 'All Status' : s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
                <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors">
                    <Plus size={16} /> Add Crop
                </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: 'Total Crops', value: crops.length, color: 'text-white' },
                    { label: 'Approved', value: crops.filter(c => c.status === 'approved').length, color: 'text-green-400' },
                    { label: 'Pending', value: crops.filter(c => c.status === 'pending').length, color: 'text-yellow-400' },
                    { label: 'Featured', value: crops.filter(c => c.featured).length, color: 'text-yellow-300' },
                ].map((s, i) => (
                    <div key={i} className="bg-[#111827] border border-white/10 rounded-2xl p-4 text-center">
                        <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                        <p className="text-gray-400 text-sm mt-1">{s.label}</p>
                    </div>
                ))}
            </div>

            {/* Grid */}
            {loading ? (
                <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filtered.map(crop => (
                        <div key={crop.id} className="bg-[#111827] border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all">
                            <div className="flex items-start justify-between mb-3">
                                <div className="flex items-center gap-3">
                                    <span className="text-3xl">{crop.image}</span>
                                    <div>
                                        <h3 className="text-white font-semibold">{crop.name}</h3>
                                        <p className="text-gray-400 text-xs">{crop.category}</p>
                                    </div>
                                </div>
                                <button onClick={() => handleToggleFeatured(crop.id)} className={`p-1.5 rounded-lg transition-colors ${crop.featured ? 'bg-yellow-500/20 text-yellow-400' : 'bg-white/5 text-gray-500 hover:text-yellow-400'}`}>
                                    <Star size={14} fill={crop.featured ? 'currentColor' : 'none'} />
                                </button>
                            </div>
                            <div className="space-y-1.5 mb-4">
                                <div className="flex justify-between text-sm"><span className="text-gray-400">Farmer</span><span className="text-gray-200">{crop.farmer}</span></div>
                                <div className="flex justify-between text-sm"><span className="text-gray-400">Price</span><span className="text-emerald-400 font-medium">₹{crop.price}/quintal</span></div>
                                <div className="flex justify-between text-sm"><span className="text-gray-400">Quantity</span><span className="text-gray-200">{crop.quantity}</span></div>
                                <div className="flex justify-between text-sm"><span className="text-gray-400">Location</span><span className="text-gray-200">{crop.location}</span></div>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className={`px-2 py-1 rounded-lg text-xs font-medium capitalize ${statusColors[crop.status]}`}>{crop.status}</span>
                                <div className="flex gap-1">
                                    {crop.status === 'pending' && (
                                        <>
                                            <button onClick={() => handleApprove(crop.id)} className="p-1.5 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors"><CheckCircle size={14} /></button>
                                            <button onClick={() => handleReject(crop.id)} className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"><XCircle size={14} /></button>
                                        </>
                                    )}
                                    <button onClick={() => handleDelete(crop.id)} className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"><Trash2 size={14} /></button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add Crop Modal */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-[#111827] border border-white/10 rounded-2xl p-6 w-full max-w-md">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="text-white font-semibold text-lg">Add New Crop</h3>
                            <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-white"><X size={20} /></button>
                        </div>
                        <div className="space-y-4">
                            <div className="flex gap-2 flex-wrap mb-2">
                                {emojis.map(e => (
                                    <button key={e} onClick={() => setNewCrop(f => ({ ...f, image: e }))} className={`text-xl p-2 rounded-lg transition-colors ${newCrop.image === e ? 'bg-emerald-500/30' : 'bg-white/5 hover:bg-white/10'}`}>{e}</button>
                                ))}
                            </div>
                            {[
                                { label: 'Crop Name', field: 'name', placeholder: 'e.g. Wheat' },
                                { label: 'Category', field: 'category', placeholder: 'e.g. Grain, Vegetable' },
                                { label: 'Price (₹/quintal)', field: 'price', placeholder: 'e.g. 2200' },
                                { label: 'Quantity', field: 'quantity', placeholder: 'e.g. 500 kg' },
                                { label: 'Location', field: 'location', placeholder: 'e.g. Punjab' },
                            ].map(({ label, field, placeholder }) => (
                                <div key={field}>
                                    <label className="text-gray-400 text-sm mb-1 block">{label}</label>
                                    <input value={newCrop[field as keyof typeof newCrop]} onChange={e => setNewCrop(f => ({ ...f, [field]: e.target.value }))} placeholder={placeholder} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50" />
                                </div>
                            ))}
                            <button onClick={handleAddCrop} className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-medium py-2.5 rounded-xl transition-colors">Add Crop</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminCrops;
