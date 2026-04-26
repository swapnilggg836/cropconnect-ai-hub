import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
    LayoutDashboard, Users, Wheat, TrendingUp, Bot, Bug, ShoppingCart,
    MessageSquare, Bell, Settings, ChevronLeft, ChevronRight, Sprout, X
} from 'lucide-react';

const navItems = [
    { path: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard', emoji: '📊' },
    { path: '/admin/users', icon: Users, label: 'User Management', emoji: '👥' },
    { path: '/admin/crops', icon: Wheat, label: 'Crop & Products', emoji: '🌾' },
    { path: '/admin/market-prices', icon: TrendingUp, label: 'Market Prices', emoji: '📈' },
    { path: '/admin/chatbot', icon: Bot, label: 'AI Chatbot', emoji: '🤖' },
    { path: '/admin/diseases', icon: Bug, label: 'Disease Mgmt', emoji: '🦠' },
    { path: '/admin/orders', icon: ShoppingCart, label: 'Orders & Bookings', emoji: '🛒' },
    { path: '/admin/feedback', icon: MessageSquare, label: 'Feedback & Reviews', emoji: '💬' },
    { path: '/admin/notifications', icon: Bell, label: 'Notifications', emoji: '📢' },
    { path: '/admin/settings', icon: Settings, label: 'Settings & Security', emoji: '🔐' },
];

interface AdminSidebarProps {
    collapsed: boolean;
    onToggle: () => void;
    mobileOpen: boolean;
    onMobileClose: () => void;
}

const AdminSidebar: React.FC<AdminSidebarProps> = ({ collapsed, onToggle, mobileOpen, onMobileClose }) => {
    const location = useLocation();

    const SidebarContent = () => (
        <div className="flex flex-col h-full">
            {/* Logo */}
            <div className={`flex items-center gap-3 p-4 border-b border-white/10 ${collapsed ? 'justify-center' : ''}`}>
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-emerald-500/20">
                    <Sprout size={18} className="text-white" />
                </div>
                {!collapsed && (
                    <div className="overflow-hidden">
                        <p className="text-white font-bold text-sm leading-tight">CropConnect AI</p>
                        <p className="text-emerald-400 text-xs">Admin Panel</p>
                    </div>
                )}
            </div>

            {/* Nav Items */}
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {navItems.map(({ path, icon: Icon, label, emoji }) => {
                    const isActive = location.pathname === path;
                    return (
                        <NavLink
                            key={path}
                            to={path}
                            onClick={onMobileClose}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative ${isActive
                                    ? 'bg-emerald-500/20 text-emerald-400 shadow-sm'
                                    : 'text-gray-400 hover:bg-white/5 hover:text-gray-200'
                                } ${collapsed ? 'justify-center' : ''}`}
                        >
                            {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-emerald-400 rounded-r-full" />}
                            <span className="text-base flex-shrink-0">{emoji}</span>
                            {!collapsed && <span className="text-sm font-medium truncate">{label}</span>}
                            {collapsed && (
                                <div className="absolute left-full ml-3 px-2 py-1 bg-gray-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
                                    {label}
                                </div>
                            )}
                        </NavLink>
                    );
                })}
            </nav>

            {/* Collapse Toggle */}
            <div className="p-3 border-t border-white/10">
                <button
                    onClick={onToggle}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-gray-400 hover:bg-white/5 hover:text-gray-200 transition-all ${collapsed ? 'justify-center' : ''}`}
                >
                    {collapsed ? <ChevronRight size={18} /> : <><ChevronLeft size={18} /><span className="text-sm">Collapse</span></>}
                </button>
            </div>
        </div>
    );

    return (
        <>
            {/* Desktop Sidebar */}
            <aside className={`hidden lg:flex flex-col bg-[#111827] border-r border-white/10 transition-all duration-300 ${collapsed ? 'w-16' : 'w-60'} flex-shrink-0`}>
                <SidebarContent />
            </aside>

            {/* Mobile Overlay */}
            {mobileOpen && (
                <div className="lg:hidden fixed inset-0 z-50 flex">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onMobileClose} />
                    <aside className="relative w-64 bg-[#111827] border-r border-white/10 flex flex-col">
                        <button onClick={onMobileClose} className="absolute top-4 right-4 text-gray-400 hover:text-white">
                            <X size={20} />
                        </button>
                        <SidebarContent />
                    </aside>
                </div>
            )}
        </>
    );
};

export default AdminSidebar;
