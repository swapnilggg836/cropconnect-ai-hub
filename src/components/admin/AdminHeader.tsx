import React from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Bell, LogOut, User, Shield } from 'lucide-react';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { useNavigate } from 'react-router-dom';

const pageTitles: Record<string, string> = {
    '/admin/dashboard': '📊 Dashboard Overview',
    '/admin/users': '👥 User Management',
    '/admin/crops': '🌾 Crop & Product Management',
    '/admin/market-prices': '📈 Market Price Management',
    '/admin/chatbot': '🤖 AI Chatbot Control',
    '/admin/diseases': '🦠 Crop Disease Management',
    '/admin/orders': '🛒 Order & Booking Management',
    '/admin/feedback': '💬 Feedback & Reviews',
    '/admin/notifications': '📢 Notification System',
    '/admin/settings': '🔐 Admin Settings & Security',
};

interface AdminHeaderProps {
    onMenuClick: () => void;
}

const AdminHeader: React.FC<AdminHeaderProps> = ({ onMenuClick }) => {
    const location = useLocation();
    const { admin, adminLogout } = useAdminAuth();
    const navigate = useNavigate();
    const title = pageTitles[location.pathname] || '🛠️ Admin Panel';

    const handleLogout = () => {
        adminLogout();
        navigate('/admin/login');
    };

    return (
        <header className="h-16 bg-[#111827] border-b border-white/10 flex items-center justify-between px-4 lg:px-6 flex-shrink-0">
            <div className="flex items-center gap-4">
                <button
                    onClick={onMenuClick}
                    className="lg:hidden text-gray-400 hover:text-white transition-colors p-1"
                >
                    <Menu size={22} />
                </button>
                <h1 className="text-white font-semibold text-lg">{title}</h1>
            </div>

            <div className="flex items-center gap-3">
                {/* Notification Bell */}
                <button className="relative w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-all">
                    <Bell size={18} />
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-400 rounded-full" />
                </button>

                {/* Admin Info */}
                <div className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center">
                        <Shield size={14} className="text-white" />
                    </div>
                    <div className="hidden sm:block">
                        <p className="text-white text-xs font-medium leading-tight">{admin?.name || 'Admin'}</p>
                        <p className="text-emerald-400 text-xs capitalize">{admin?.role || 'admin'}</p>
                    </div>
                </div>

                {/* Logout */}
                <button
                    onClick={handleLogout}
                    className="w-9 h-9 rounded-xl bg-red-500/10 hover:bg-red-500/20 flex items-center justify-center text-red-400 hover:text-red-300 transition-all"
                    title="Logout"
                >
                    <LogOut size={16} />
                </button>
            </div>
        </header>
    );
};

export default AdminHeader;
