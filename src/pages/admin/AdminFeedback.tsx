import React, { useState, useEffect } from 'react';
import { adminApi } from '@/services/adminApi';
import { Trash2, Star, ThumbsUp, ThumbsDown, Minus, BarChart2 } from 'lucide-react';

const sentimentConfig: Record<string, { color: string; icon: any; bg: string }> = {
    positive: { color: 'text-green-400', icon: ThumbsUp, bg: 'bg-green-500/10 border-green-500/20' },
    negative: { color: 'text-red-400', icon: ThumbsDown, bg: 'bg-red-500/10 border-red-500/20' },
    neutral: { color: 'text-yellow-400', icon: Minus, bg: 'bg-yellow-500/10 border-yellow-500/20' },
};

const AdminFeedback: React.FC = () => {
    const [feedback, setFeedback] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [toast, setToast] = useState('');

    useEffect(() => {
        adminApi.getFeedback().then(data => { setFeedback(data || []); setLoading(false); });
    }, []);

    const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };
    const handleDelete = (id: string) => { setFeedback(prev => prev.filter(f => f.id !== id)); showToast('Feedback deleted.'); };

    const filtered = filter === 'all' ? feedback : filter === 'spam' ? feedback.filter(f => f.spam) : feedback.filter(f => f.sentiment === filter);

    const avgRating = feedback.length ? (feedback.reduce((a, f) => a + f.rating, 0) / feedback.length).toFixed(1) : '0';
    const positive = feedback.filter(f => f.sentiment === 'positive').length;
    const negative = feedback.filter(f => f.sentiment === 'negative').length;
    const neutral = feedback.filter(f => f.sentiment === 'neutral').length;
    const total = feedback.length || 1;

    return (
        <div className="space-y-5">
            {toast && <div className="fixed top-4 right-4 z-50 bg-emerald-500 text-white px-4 py-2 rounded-xl shadow-lg text-sm">✓ {toast}</div>}

            {/* Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Rating Overview */}
                <div className="bg-[#111827] border border-white/10 rounded-2xl p-5 text-center">
                    <p className="text-5xl font-bold text-white mb-1">{avgRating}</p>
                    <div className="flex justify-center gap-1 mb-2">
                        {[1, 2, 3, 4, 5].map(s => <Star key={s} size={16} className={s <= Math.round(Number(avgRating)) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'} />)}
                    </div>
                    <p className="text-gray-400 text-sm">Average Rating ({feedback.length} reviews)</p>
                </div>

                {/* Sentiment Analysis */}
                <div className="lg:col-span-2 bg-[#111827] border border-white/10 rounded-2xl p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <BarChart2 size={18} className="text-emerald-400" />
                        <h3 className="text-white font-semibold">Sentiment Analysis</h3>
                    </div>
                    <div className="space-y-3">
                        {[
                            { label: 'Positive', count: positive, color: 'bg-green-500', pct: Math.round((positive / total) * 100) },
                            { label: 'Neutral', count: neutral, color: 'bg-yellow-500', pct: Math.round((neutral / total) * 100) },
                            { label: 'Negative', count: negative, color: 'bg-red-500', pct: Math.round((negative / total) * 100) },
                        ].map(s => (
                            <div key={s.label}>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-gray-300">{s.label}</span>
                                    <span className="text-gray-400">{s.count} ({s.pct}%)</span>
                                </div>
                                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                                    <div className={`h-full ${s.color} rounded-full transition-all duration-700`} style={{ width: `${s.pct}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-2 flex-wrap">
                {[
                    { id: 'all', label: '📋 All' },
                    { id: 'positive', label: '👍 Positive' },
                    { id: 'neutral', label: '😐 Neutral' },
                    { id: 'negative', label: '👎 Negative' },
                    { id: 'spam', label: '🚫 Spam' },
                ].map(f => (
                    <button key={f.id} onClick={() => setFilter(f.id)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${filter === f.id ? 'bg-emerald-500 text-white' : 'bg-[#111827] border border-white/10 text-gray-400 hover:text-white'}`}>
                        {f.label}
                    </button>
                ))}
            </div>

            {/* Feedback List */}
            {loading ? (
                <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>
            ) : (
                <div className="space-y-3">
                    {filtered.map(fb => {
                        const sc = sentimentConfig[fb.sentiment];
                        const SentIcon = sc?.icon;
                        return (
                            <div key={fb.id} className={`bg-[#111827] border rounded-2xl p-5 ${fb.spam ? 'border-red-500/30' : 'border-white/10'} hover:border-white/20 transition-all`}>
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2 flex-wrap">
                                            <span className="text-white font-medium text-sm">{fb.user}</span>
                                            <span className="text-gray-500 text-xs">→</span>
                                            <span className="text-gray-300 text-sm">{fb.target}</span>
                                            <div className="flex gap-0.5">
                                                {[1, 2, 3, 4, 5].map(s => <Star key={s} size={12} className={s <= fb.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'} />)}
                                            </div>
                                            {fb.spam && <span className="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded-lg">SPAM</span>}
                                            <span className="text-gray-500 text-xs">{fb.date}</span>
                                        </div>
                                        <p className="text-gray-300 text-sm mb-3">{fb.comment}</p>
                                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${sc?.bg} ${sc?.color}`}>
                                            {SentIcon && <SentIcon size={12} />}
                                            {fb.sentiment}
                                        </div>
                                    </div>
                                    <button onClick={() => handleDelete(fb.id)} className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors flex-shrink-0">
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                    {filtered.length === 0 && <div className="text-center py-12 text-gray-500">No feedback found</div>}
                </div>
            )}
        </div>
    );
};

export default AdminFeedback;
