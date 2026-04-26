import React, { useState, useEffect } from 'react';
import { adminApi } from '@/services/adminApi';
import { Upload, Trash2, RefreshCw, Flag, MessageSquare, FileText, HelpCircle, Plus, X } from 'lucide-react';

const AdminChatbot: React.FC = () => {
    const [chatLogs, setChatLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [retraining, setRetraining] = useState(false);
    const [toast, setToast] = useState('');
    const [activeTab, setActiveTab] = useState<'logs' | 'faq' | 'docs'>('logs');
    const [faqs, setFaqs] = useState([
        { id: 'f1', question: 'How to detect crop disease?', answer: 'Use our AI disease detection tool by uploading a photo.', active: true },
        { id: 'f2', question: 'How to check market prices?', answer: 'Visit Market Analytics section for real-time APMC prices.', active: true },
        { id: 'f3', question: 'How to book a doctor?', answer: 'Go to Services > Doctor Consultation to book an appointment.', active: true },
    ]);
    const [docs, setDocs] = useState([
        { id: 'd1', name: 'crop_diseases_guide.pdf', size: '2.4 MB', uploaded: '2024-02-10', status: 'processed' },
        { id: 'd2', name: 'fertilizer_manual.txt', size: '156 KB', uploaded: '2024-02-12', status: 'processed' },
        { id: 'd3', name: 'weather_patterns.pdf', size: '1.8 MB', uploaded: '2024-02-15', status: 'processing' },
    ]);
    const [showFaqModal, setShowFaqModal] = useState(false);
    const [newFaq, setNewFaq] = useState({ question: '', answer: '' });

    useEffect(() => {
        adminApi.getChatLogs().then(data => { setChatLogs(data || []); setLoading(false); });
    }, []);

    const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

    const handleDeleteLog = (id: string) => { setChatLogs(prev => prev.filter(l => l.id !== id)); showToast('Chat log deleted.'); };
    const handleRetrain = async () => {
        setRetraining(true);
        await new Promise(r => setTimeout(r, 2500));
        setRetraining(false);
        showToast('Model retrained successfully! 🎉');
    };
    const handleAddFaq = () => {
        if (!newFaq.question || !newFaq.answer) return;
        setFaqs(prev => [...prev, { id: `f${Date.now()}`, ...newFaq, active: true }]);
        setNewFaq({ question: '', answer: '' });
        setShowFaqModal(false);
        showToast('FAQ added!');
    };

    const tabs = [
        { id: 'logs', label: 'Chat Logs', icon: MessageSquare },
        { id: 'faq', label: 'FAQ Database', icon: HelpCircle },
        { id: 'docs', label: 'Knowledge Docs', icon: FileText },
    ];

    return (
        <div className="space-y-5">
            {toast && <div className="fixed top-4 right-4 z-50 bg-emerald-500 text-white px-4 py-2 rounded-xl shadow-lg text-sm">✓ {toast}</div>}

            {/* Header Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex gap-2 flex-1">
                    {tabs.map(({ id, label, icon: Icon }) => (
                        <button key={id} onClick={() => setActiveTab(id as any)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${activeTab === id ? 'bg-emerald-500 text-white' : 'bg-[#111827] border border-white/10 text-gray-400 hover:text-white'}`}>
                            <Icon size={14} /> {label}
                        </button>
                    ))}
                </div>
                <button onClick={handleRetrain} disabled={retraining} className="flex items-center gap-2 bg-purple-500/20 border border-purple-500/30 text-purple-400 hover:bg-purple-500/30 px-4 py-2.5 rounded-xl text-sm font-medium transition-all disabled:opacity-60">
                    <RefreshCw size={14} className={retraining ? 'animate-spin' : ''} />
                    {retraining ? 'Retraining...' : 'Retrain Model'}
                </button>
            </div>

            {/* Chat Logs */}
            {activeTab === 'logs' && (
                <div className="bg-[#111827] border border-white/10 rounded-2xl overflow-hidden">
                    <div className="p-4 border-b border-white/10">
                        <h3 className="text-white font-semibold">Chat Logs ({chatLogs.length})</h3>
                        <p className="text-gray-400 text-xs mt-1">Review and moderate AI chatbot conversations</p>
                    </div>
                    {loading ? (
                        <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>
                    ) : (
                        <div className="divide-y divide-white/5">
                            {chatLogs.map(log => (
                                <div key={log.id} className={`p-4 hover:bg-white/3 transition-colors ${log.flagged ? 'bg-red-500/5 border-l-2 border-red-500' : ''}`}>
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                                <span className="text-white text-sm font-medium">{log.user}</span>
                                                {log.flagged && <span className="flex items-center gap-1 px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded-lg"><Flag size={10} /> Flagged</span>}
                                                <span className="text-gray-500 text-xs">{log.timestamp}</span>
                                            </div>
                                            <div className="bg-white/5 rounded-xl p-3 mb-2">
                                                <p className="text-gray-300 text-sm"><span className="text-gray-500">Q:</span> {log.query}</p>
                                            </div>
                                            <div className="bg-emerald-500/5 rounded-xl p-3">
                                                <p className="text-gray-300 text-sm"><span className="text-emerald-400">A:</span> {log.response}</p>
                                            </div>
                                        </div>
                                        <button onClick={() => handleDeleteLog(log.id)} className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors flex-shrink-0">
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* FAQ Database */}
            {activeTab === 'faq' && (
                <div className="space-y-4">
                    <div className="flex justify-end">
                        <button onClick={() => setShowFaqModal(true)} className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors">
                            <Plus size={14} /> Add FAQ
                        </button>
                    </div>
                    {faqs.map(faq => (
                        <div key={faq.id} className="bg-[#111827] border border-white/10 rounded-2xl p-5">
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                    <p className="text-white font-medium mb-2">❓ {faq.question}</p>
                                    <p className="text-gray-400 text-sm">💡 {faq.answer}</p>
                                </div>
                                <div className="flex gap-2 flex-shrink-0">
                                    <button onClick={() => setFaqs(prev => prev.map(f => f.id === faq.id ? { ...f, active: !f.active } : f))} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${faq.active ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                                        {faq.active ? 'Active' : 'Inactive'}
                                    </button>
                                    <button onClick={() => setFaqs(prev => prev.filter(f => f.id !== faq.id))} className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Knowledge Docs */}
            {activeTab === 'docs' && (
                <div className="space-y-4">
                    <div className="border-2 border-dashed border-white/10 hover:border-emerald-500/30 rounded-2xl p-8 text-center transition-colors cursor-pointer">
                        <Upload size={32} className="text-gray-500 mx-auto mb-3" />
                        <p className="text-white font-medium mb-1">Upload Knowledge Document</p>
                        <p className="text-gray-400 text-sm">Supports PDF, TXT, DOCX files</p>
                        <button className="mt-4 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 px-4 py-2 rounded-xl text-sm hover:bg-emerald-500/30 transition-colors">
                            Browse Files
                        </button>
                    </div>
                    {docs.map(doc => (
                        <div key={doc.id} className="bg-[#111827] border border-white/10 rounded-2xl p-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                                    <FileText size={18} className="text-blue-400" />
                                </div>
                                <div>
                                    <p className="text-white text-sm font-medium">{doc.name}</p>
                                    <p className="text-gray-400 text-xs">{doc.size} · Uploaded {doc.uploaded}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className={`px-2 py-1 rounded-lg text-xs font-medium ${doc.status === 'processed' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                                    {doc.status}
                                </span>
                                <button onClick={() => setDocs(prev => prev.filter(d => d.id !== doc.id))} className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add FAQ Modal */}
            {showFaqModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-[#111827] border border-white/10 rounded-2xl p-6 w-full max-w-md">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="text-white font-semibold text-lg">Add FAQ</h3>
                            <button onClick={() => setShowFaqModal(false)} className="text-gray-400 hover:text-white"><X size={20} /></button>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="text-gray-400 text-sm mb-1 block">Question</label>
                                <input value={newFaq.question} onChange={e => setNewFaq(f => ({ ...f, question: e.target.value }))} placeholder="Enter FAQ question..." className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50" />
                            </div>
                            <div>
                                <label className="text-gray-400 text-sm mb-1 block">Answer</label>
                                <textarea value={newFaq.answer} onChange={e => setNewFaq(f => ({ ...f, answer: e.target.value }))} placeholder="Enter FAQ answer..." rows={3} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50 resize-none" />
                            </div>
                            <button onClick={handleAddFaq} className="w-full bg-emerald-500 hover:bg-emerald-400 text-white font-medium py-2.5 rounded-xl transition-colors">Add FAQ</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminChatbot;
