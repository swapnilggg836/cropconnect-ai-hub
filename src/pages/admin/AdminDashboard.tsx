import React, { useState, useEffect } from 'react';
import { adminApi, mockMonthlyGrowth } from '@/services/adminApi';
import { Users, Wheat, ShoppingCart, TrendingUp, UserCheck, UserX, AlertTriangle, Activity, ArrowUpRight, ArrowDownRight, Zap, MapPin } from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, sub, color, trend }: any) => (
    <div className="bg-[#111827] border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all group">
        <div className="flex items-start justify-between mb-4">
            <div className={`w-11 h-11 rounded-xl ${color} flex items-center justify-center`}>
                <Icon size={20} className="text-white" />
            </div>
            {trend !== undefined && (
                <span className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg ${trend >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                    {trend >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                    {Math.abs(trend)}%
                </span>
            )}
        </div>
        <p className="text-2xl font-bold text-white mb-1">{value}</p>
        <p className="text-gray-400 text-sm">{label}</p>
        {sub && <p className="text-gray-500 text-xs mt-1">{sub}</p>}
    </div>
);

const MiniBarChart = ({ data }: { data: { month: string; value: number; color: string }[] }) => {
    const max = Math.max(...data.map(d => d.value));
    return (
        <div className="flex items-end gap-2 h-24">
            {data.map((d, i) => (
                <div key={i} className="flex flex-col items-center gap-1 flex-1">
                    <div
                        className={`w-full rounded-t-md ${d.color} transition-all duration-500`}
                        style={{ height: `${(d.value / max) * 80}px` }}
                    />
                    <span className="text-gray-500 text-xs">{d.month}</span>
                </div>
            ))}
        </div>
    );
};

const AdminDashboard: React.FC = () => {
    const [stats, setStats] = useState<any>(null);
    const [growth, setGrowth] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            const [s, g] = await Promise.all([adminApi.getStats(), adminApi.getMonthlyGrowth()]);
            setStats(s);
            setGrowth(g || mockMonthlyGrowth);
            setLoading(false);
        };
        load();
    }, []);

    if (loading) return (
        <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
    );

    const statCards = [
        { icon: Users, label: 'Total Users', value: stats?.totalUsers?.toLocaleString(), sub: `+${stats?.newUsersToday} today`, color: 'bg-blue-500/20', trend: 12 },
        { icon: Wheat, label: 'Crops Listed', value: stats?.totalCrops?.toLocaleString(), sub: 'Active listings', color: 'bg-emerald-500/20', trend: 8 },
        { icon: ShoppingCart, label: 'Total Orders', value: stats?.totalOrders?.toLocaleString(), sub: 'All time', color: 'bg-purple-500/20', trend: 15 },
        { icon: TrendingUp, label: 'Revenue', value: `₹${(stats?.totalRevenue / 100000).toFixed(1)}L`, sub: 'This month', color: 'bg-yellow-500/20', trend: 22 },
        { icon: UserCheck, label: 'Active Users', value: stats?.activeUsers?.toLocaleString(), sub: 'Currently active', color: 'bg-green-500/20', trend: 5 },
        { icon: UserX, label: 'Inactive Users', value: stats?.inactiveUsers?.toLocaleString(), sub: 'Need re-engagement', color: 'bg-gray-500/20', trend: -3 },
        { icon: AlertTriangle, label: 'Pending Approvals', value: stats?.pendingApprovals, sub: 'Awaiting review', color: 'bg-orange-500/20', trend: undefined },
        { icon: Activity, label: 'Fraud Alerts', value: stats?.fraudAlerts, sub: 'Needs attention', color: 'bg-red-500/20', trend: undefined },
    ];

    const recentActivities = [
        { action: '👤 New farmer registered', time: '2 min ago', type: 'user' },
        { action: '🌾 Wheat listing approved', time: '8 min ago', type: 'crop' },
        { action: '📦 Order #ORD-2024-005 confirmed', time: '15 min ago', type: 'order' },
        { action: '🚨 Fraud alert: suspicious activity', time: '22 min ago', type: 'alert' },
        { action: '💬 Spam feedback deleted', time: '35 min ago', type: 'feedback' },
        { action: '📢 Weather alert sent to all farmers', time: '1 hr ago', type: 'notification' },
    ];

    const roleBreakdown = [
        { role: 'Farmers', count: stats?.totalFarmers, color: 'bg-emerald-500', pct: Math.round((stats?.totalFarmers / stats?.totalUsers) * 100) },
        { role: 'Labor', count: stats?.totalLabor, color: 'bg-blue-500', pct: Math.round((stats?.totalLabor / stats?.totalUsers) * 100) },
        { role: 'Doctors', count: stats?.totalDoctors, color: 'bg-purple-500', pct: Math.round((stats?.totalDoctors / stats?.totalUsers) * 100) },
        { role: 'Shop Owners', count: stats?.totalShopOwners, color: 'bg-yellow-500', pct: Math.round((stats?.totalShopOwners / stats?.totalUsers) * 100) },
        { role: 'Transporters', count: stats?.totalTransporters, color: 'bg-orange-500', pct: Math.round((stats?.totalTransporters / stats?.totalUsers) * 100) },
    ];

    const chartData = growth.map((g, i) => ({
        month: g.month,
        value: g.users,
        color: i === growth.length - 1 ? 'bg-emerald-500' : 'bg-emerald-500/40',
    }));

    return (
        <div className="space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {statCards.map((card, i) => <StatCard key={i} {...card} />)}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Monthly Growth Chart */}
                <div className="lg:col-span-2 bg-[#111827] border border-white/10 rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-white font-semibold">Monthly Growth</h3>
                            <p className="text-gray-400 text-sm">User registrations over 6 months</p>
                        </div>
                        <span className="text-emerald-400 text-sm font-medium bg-emerald-500/10 px-3 py-1 rounded-lg">+{Math.round(((growth[growth.length - 1]?.users - growth[0]?.users) / growth[0]?.users) * 100)}% growth</span>
                    </div>
                    <MiniBarChart data={chartData} />
                    <div className="mt-4 grid grid-cols-3 gap-3">
                        {growth.slice(-3).map((g, i) => (
                            <div key={i} className="bg-white/5 rounded-xl p-3">
                                <p className="text-gray-400 text-xs">{g.month}</p>
                                <p className="text-white font-semibold text-sm">{g.users.toLocaleString()} users</p>
                                <p className="text-emerald-400 text-xs">₹{(g.revenue / 100000).toFixed(1)}L revenue</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* User Role Breakdown */}
                <div className="bg-[#111827] border border-white/10 rounded-2xl p-5">
                    <h3 className="text-white font-semibold mb-4">User Breakdown</h3>
                    <div className="space-y-3">
                        {roleBreakdown.map((r, i) => (
                            <div key={i}>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-gray-300">{r.role}</span>
                                    <span className="text-gray-400">{r.count?.toLocaleString()} ({r.pct}%)</span>
                                </div>
                                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                                    <div className={`h-full ${r.color} rounded-full transition-all duration-700`} style={{ width: `${r.pct}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Activity */}
                <div className="bg-[#111827] border border-white/10 rounded-2xl p-5">
                    <h3 className="text-white font-semibold mb-4">Recent Activity</h3>
                    <div className="space-y-3">
                        {recentActivities.map((a, i) => (
                            <div key={i} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                                <p className="text-gray-300 text-sm">{a.action}</p>
                                <span className="text-gray-500 text-xs whitespace-nowrap ml-2">{a.time}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* AI Insights */}
                <div className="bg-[#111827] border border-white/10 rounded-2xl p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <Zap size={18} className="text-yellow-400" />
                        <h3 className="text-white font-semibold">AI Insights</h3>
                    </div>
                    <div className="space-y-3">
                        {[
                            { icon: '📈', text: 'Wheat prices expected to rise 8% next week based on market trends', type: 'price' },
                            { icon: '🌧️', text: 'Heavy rainfall predicted in Punjab — alert farmers for crop protection', type: 'weather' },
                            { icon: '👥', text: 'User growth rate is 22% above target — peak season approaching', type: 'growth' },
                            { icon: '🚨', text: '5 suspicious accounts detected — review recommended', type: 'fraud' },
                            { icon: '🌾', text: 'Tomato supply shortage predicted — 15% price increase likely', type: 'supply' },
                        ].map((insight, i) => (
                            <div key={i} className="flex items-start gap-3 p-3 bg-white/5 rounded-xl hover:bg-white/8 transition-colors">
                                <span className="text-lg flex-shrink-0">{insight.icon}</span>
                                <p className="text-gray-300 text-sm leading-relaxed">{insight.text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
