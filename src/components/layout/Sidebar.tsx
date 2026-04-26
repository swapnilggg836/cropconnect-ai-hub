import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Newspaper,
  ShoppingBag,
  MessageSquare,
  Wrench,
  Bot,
  Cloud,
  User,
} from 'lucide-react';
import { useLanguage } from '@/i18n';
import { cn } from '@/lib/utils';

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, labelKey: 'dashboard' as const },
  { path: '/feed', icon: Newspaper, labelKey: 'feed' as const },
  { path: '/marketplace', icon: ShoppingBag, labelKey: 'marketplace' as const },
  { path: '/chat', icon: MessageSquare, labelKey: 'messages' as const },
  { path: '/services', icon: Wrench, labelKey: 'services' as const },
  { path: '/ai-advisor', icon: Bot, labelKey: 'aiAdvisor' as const },
  { path: '/weather', icon: Cloud, labelKey: 'weather' as const },
  { path: '/profile', icon: User, labelKey: 'profile' as const },
];

export const Sidebar: React.FC = () => {
  const { t } = useLanguage();
  const location = useLocation();

  return (
    <aside className="hidden md:flex flex-col w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border min-h-[calc(100vh-64px)]">
      <nav className="flex-1 p-4 space-y-2">
        {navItems.map(({ path, icon: Icon, labelKey }) => {
          const isActive = location.pathname === path || location.pathname.startsWith(`${path}/`);

          return (
            <NavLink
              key={path}
              to={path}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-md"
                  : "hover:bg-sidebar-accent text-sidebar-foreground"
              )}
            >
              <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              <span>{t(labelKey)}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="bg-sidebar-accent rounded-2xl p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-sidebar-primary flex items-center justify-center">
              <Bot size={20} className="text-sidebar-primary-foreground" />
            </div>
            <div>
              <p className="font-semibold text-sm">AI Assistant</p>
              <p className="text-xs text-sidebar-foreground/70">Always available</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
