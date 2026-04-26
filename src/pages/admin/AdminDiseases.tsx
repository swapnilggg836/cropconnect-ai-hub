import React, { useState, useEffect } from 'react';
import { adminApi } from '@/services/adminApi';
import { Plus, Trash2, X, AlertTriangle } from 'lucide-react';

const severityColors: Record<string, string> = {
    high: 'bg-red-500/20 text-red-400 border-red-500/30',
    medium: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    low: 'bg-green-500/20 text-green-400 border-green-500/30',
};

const AdminDiseases: React.FC = () => {
    const [diseases, setDiseases] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [toast, setToast] = useState('');
    const [newDisease, setNewDisease] = useState({ name: '', crop: '', severity: 'medium', treatment: '', doctorRec: '', image: '🍂', cases: 0 });

    useEffect(() => {
        adminApi.getDiseases().then(data => { setDiseases(data || []); setLoading(false); });
    }, []);

    const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

    const handleDelete = (id: string) => { setDiseases(prev => prev.filter(d => d.id !== id)); showToast('Disease record deleted.'); };
    const handleAdd = () => {
        if (!newDisease.name || !newDisease.crop) return;
        setDiseases(prev => [...prev, { id: `d${Date.now()}`, ...newDisease }]);
        setNewDisease({ name: '', crop: '', severity: 'medium', treatment: '', doctorRec: '', image: '🍂', cases: 0 });
        setShowAddModal(false);
        showToast('Disease record added!');
    };

    const emojis = ['🍂', '🌫️', '🌱', '🍄', '🦠', '🌿', '🍃', '🌾'];

    return (
        <div className="space-y-5">
            {toast && <div className="fixed top-4 right-4 z-50 bg-emerald-500 text-white px-4 py-2 rounded-xl shadow-lg text-sm">✓ {toast}</div>}

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
                {[
                    { label: 'Total Diseases', value: diseases.length, color: 'text-white' },
                    { label: 'High Severity', value: diseases.filter(d => d.severity === 'high').length, color: 'text-red-400' },
                    { label: 'Total Cases', value: diseases.reduce((a, d) => a + (d.cases || 0), 0), color: 'text-yellow-400' },
                ].map((s, i) => (
                    <div key={i} className="bg-[#111827] border border-white/10 rounded-2xl p-4 text-center">
                        <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                        <p className="text-gray-400 text-sm mt-1">{s.label}</p>
                    </div>
                ))}
            </div>

            <div className="flex justify-end">
                <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors">
                    <Plus size={14} /> Add Disease
                </button>
            </div>

            {loading ? (
                <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {diseases.map(disease => (
                        <div key={disease.id} className={`bg-[#111827] border rounded-2xl p-5 hover:border-white/20 transition-all ${severityColors[disease.severity]?.split(' ')[2] || 'border-white/10'}`}>
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center gap-3">
                                    <span className="text-3xl">{disease.image}</span>
                                    <div>
                                        <h3 className="text-white font-semibold">{disease.name}</h3>
                                        <p className="text-gray-400 text-sm">Affects: {disease.crop}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={`px-2 py-1 rounded-lg text-xs font-medium border ${severityColors[disease.severity]}`}>
                                        {disease.severity} severity
                                    </span>
                                    <button onClick={() => handleDelete(disease.id)} className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <div className="bg-white/5 rounded-xl p-3">
                                    <p className="text-gray-400 text-xs mb-1">💊 Treatment</p>
                                    <p className="text-gray-200 text-sm">{disease.treatment}</p>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-gray-400 text-xs">👨‍⚕️ Doctor Recommendation</p>
                                        <p className="text-emerald-400 text-sm font-medium">{disease.doctorRec}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-gray-400 text-xs">Reported Cases</p>
                                        <p className="text-white font-semibold">{disease.cases}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-[#111827] border border-white/10 rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="text-white font-semibold text-lg">Add Disease Record</h3>
                            <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-white"><X size={20} /></button>
                        </div>
                        <div className="space-y-4">
                            <div className="flex gap-2 flex-wrap">
                                {emojis.map(e => (
                                    <button key={e} onClick={() => setNewDisease(f => ({ ...f, image: e }))} className={`text-xl p-2 rounded-lg transition-colors ${newDisease.image === e ? 'bg-emerald-500/30' : 'bg-white/5 hover:bg-white/10'}`}>{e}</button>
                                ))}
                            </div>
                            {[
                                { label: 'Disease Name', field: 'name', placeholder: 'e.g. Leaf Blight' },
                                { label: 'Affected Crop', field: 'crop', placeholder: 'e.g. Wheat' },
                                { label: 'Treatment', field: 'treatment', placeholder: 'e.g. Apply copper fungicide' },
                                { label: 'Doctor Recommendation', field: 'doctorRec', placeholder: 'e.g. Dr. Priya Sharma' },
                            ].map(({ label, field, placeholder }) => (
                                <div key={field}>
                                    <label className="text-gray-400 text-sm mb-1 block">{label}</label>
                                    <input value={newDisease[field as keyof typeof newDisease] as string} onChange={e => setNewDisease(f => ({ ...f, [field]: e.target.value }))} placeholder={placeholder} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50" />
                                </div>
                            ))}
                            <div>
                                <label className="text-gray-400 text-sm mb-1 block">Severity</label>
                                <select value={newDisease.severity} onChange={e => setNewDisease(f => ({ ...f, severity: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none">
                                    {['low', 'medium', 'high'].map(s => <option key={s} value={s} className="bg-gray-900">{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                                </select>
                            </div>
                            <button onClick={handleAdd} className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-medium py-2.5 rounded-xl transition-colors">Add Disease</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDiseases;
