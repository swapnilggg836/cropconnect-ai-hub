import React, { useState, useEffect } from 'react';
import { adminApi } from '@/services/adminApi';
import { Search, Filter, UserCheck, UserX, Trash2, Edit, Eye, ChevronDown, X } from 'lucide-react';

const roles = ['all', 'farmer', 'labor', 'doctor', 'shop', 'transporter'];
const statuses = ['all', 'active', 'pending', 'blocked'];

const roleColors: Record<string, string> = {
    farmer: 'bg-emerald-500/20 text-emerald-400',
    labor: 'bg-blue-500/20 text-blue-400',
    doctor: 'bg-purple-500/20 text-purple-400',
    shop: 'bg-yellow-500/20 text-yellow-400',
    transporter: 'bg-orange-500/20 text-orange-400',
};

const statusColors: Record<string, string> = {
    active: 'bg-green-500/20 text-green-400',
    pending: 'bg-yellow-500/20 text-yellow-400',
    blocked: 'bg-red-500/20 text-red-400',
};

const AdminUsers: React.FC = () => {
    const [users, setUsers] = useState<any[]>([]);
    const [filtered, setFiltered] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [roleFilter, setRoleFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [toast, setToast] = useState('');

    useEffect(() => {
        adminApi.getUsers().then(data => {
            setUsers(data || []);
            setFiltered(data || []);
            setLoading(false);
        });
    }, []);

    useEffect(() => {
        let result = users;
        if (roleFilter !== 'all') result = result.filter(u => u.role === roleFilter);
        if (statusFilter !== 'all') result = result.filter(u => u.status === statusFilter);
        if (search) result = result.filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()));
        setFiltered(result);
    }, [roleFilter, statusFilter, search, users]);

    const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

    const handleStatusChange = async (userId: string, newStatus: 'active' | 'blocked') => {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: newStatus } : u));
        showToast(`User ${newStatus === 'blocked' ? 'blocked' : 'unblocked'} successfully`);
    };

    const handleDelete = async (userId: string) => {
        setUsers(prev => prev.filter(u => u.id !== userId));
        showToast('User deleted successfully');
    };

    const handleApprove = async (userId: string) => {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: 'active' } : u));
        showToast('User approved successfully');
    };

    const counts = {
        all: users.length,
        farmer: users.filter(u => u.role === 'farmer').length,
        labor: users.filter(u => u.role === 'labor').length,
        doctor: users.filter(u => u.role === 'doctor').length,
        shop: users.filter(u => u.role === 'shop').length,
        transporter: users.filter(u => u.role === 'transporter').length,
    };

    return (
        <div className="space-y-5">
            {toast && (
                <div className="fixed top-4 right-4 z-50 bg-emerald-500 text-white px-4 py-2 rounded-xl shadow-lg text-sm animate-fade-in">
                    ✓ {toast}
                </div>
            )}

            {/* Filters */}
            <div className="bg-[#111827] border border-white/10 rounded-2xl p-4">
                <div className="flex flex-col lg:flex-row gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                        <input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search users by name or email..."
                            className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500/50"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value)}
                        className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-gray-300 text-sm focus:outline-none focus:border-emerald-500/50"
                    >
                        {statuses.map(s => <option key={s} value={s} className="bg-gray-900">{s === 'all' ? 'All Status' : s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                    </select>
                </div>

                {/* Role Tabs */}
                <div className="flex gap-2 mt-4 flex-wrap">
                    {roles.map(role => (
                        <button
                            key={role}
                            onClick={() => setRoleFilter(role)}
                            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${roleFilter === role ? 'bg-emerald-500 text-white' : 'bg-white/5 text-gray-400 hover:bg-white/10'}`}
                        >
                            {role === 'all' ? '👥 All' : role.charAt(0).toUpperCase() + role.slice(1)}
                            <span className="ml-1.5 text-xs opacity-70">({counts[role as keyof typeof counts] || 0})</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Table */}
            <div className="bg-[#111827] border border-white/10 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-white/10 flex items-center justify-between">
                    <h3 className="text-white font-semibold">Users ({filtered.length})</h3>
                </div>
                {loading ? (
                    <div className="flex items-center justify-center h-40">
                        <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-white/5">
                                    {['User', 'Role', 'Location', 'Status', 'Joined', 'Last Active', 'Actions'].map(h => (
                                        <th key={h} className="text-left text-gray-500 text-xs font-medium px-4 py-3 uppercase tracking-wider">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(user => (
                                    <tr key={user.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400/20 to-green-600/20 flex items-center justify-center text-sm font-bold text-emerald-400">
                                                    {user.name[0]}
                                                </div>
                                                <div>
                                                    <p className="text-white text-sm font-medium">{user.name}</p>
                                                    <p className="text-gray-500 text-xs">{user.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`px-2 py-1 rounded-lg text-xs font-medium capitalize ${roleColors[user.role] || 'bg-gray-500/20 text-gray-400'}`}>
                                                {user.role}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-gray-400 text-sm">{user.location}</td>
                                        <td className="px-4 py-3">
                                            <span className={`px-2 py-1 rounded-lg text-xs font-medium capitalize ${statusColors[user.status] || 'bg-gray-500/20 text-gray-400'}`}>
                                                {user.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-gray-400 text-xs">{user.joinDate}</td>
                                        <td className="px-4 py-3 text-gray-400 text-xs">{user.lastActive}</td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-1">
                                                <button onClick={() => setSelectedUser(user)} className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors" title="View">
                                                    <Eye size={14} />
                                                </button>
                                                {user.status === 'pending' && (
                                                    <button onClick={() => handleApprove(user.id)} className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors" title="Approve">
                                                        <UserCheck size={14} />
                                                    </button>
                                                )}
                                                {user.status === 'active' ? (
                                                    <button onClick={() => handleStatusChange(user.id, 'blocked')} className="p-1.5 rounded-lg bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 transition-colors" title="Block">
                                                        <UserX size={14} />
                                                    </button>
                                                ) : user.status === 'blocked' ? (
                                                    <button onClick={() => handleStatusChange(user.id, 'active')} className="p-1.5 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition-colors" title="Unblock">
                                                        <UserCheck size={14} />
                                                    </button>
                                                ) : null}
                                                <button onClick={() => handleDelete(user.id)} className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors" title="Delete">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {filtered.length === 0 && (
                            <div className="text-center py-12 text-gray-500">No users found matching your filters</div>
                        )}
                    </div>
                )}
            </div>

            {/* User Detail Modal */}
            {selectedUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-[#111827] border border-white/10 rounded-2xl p-6 w-full max-w-md">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="text-white font-semibold text-lg">User Details</h3>
                            <button onClick={() => setSelectedUser(null)} className="text-gray-400 hover:text-white"><X size={20} /></button>
                        </div>
                        <div className="flex items-center gap-4 mb-5">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-400/20 to-green-600/20 flex items-center justify-center text-2xl font-bold text-emerald-400">
                                {selectedUser.name[0]}
                            </div>
                            <div>
                                <p className="text-white font-semibold text-lg">{selectedUser.name}</p>
                                <p className="text-gray-400 text-sm">{selectedUser.email}</p>
                                <span className={`px-2 py-0.5 rounded-lg text-xs font-medium capitalize ${roleColors[selectedUser.role]}`}>{selectedUser.role}</span>
                            </div>
                        </div>
                        <div className="space-y-3">
                            {[
                                { label: 'Phone', value: selectedUser.phone },
                                { label: 'Location', value: selectedUser.location },
                                { label: 'Status', value: selectedUser.status },
                                { label: 'Joined', value: selectedUser.joinDate },
                                { label: 'Last Active', value: selectedUser.lastActive },
                            ].map(({ label, value }) => (
                                <div key={label} className="flex justify-between py-2 border-b border-white/5">
                                    <span className="text-gray-400 text-sm">{label}</span>
                                    <span className="text-white text-sm capitalize">{value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminUsers;
