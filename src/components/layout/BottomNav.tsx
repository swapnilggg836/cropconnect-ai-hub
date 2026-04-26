import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  MessageSquare,
  Wrench,
  User,
} from 'lucide-react';
import { useLanguage } from '@/i18n';
import { cn } from '@/lib/utils';

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, labelKey: 'dashboard' as const },
  { path: '/marketplace', icon: ShoppingBag, labelKey: 'marketplace' as const },
  { path: '/chat', icon: MessageSquare, labelKey: 'messages' as const },
  { path: '/services', icon: Wrench, labelKey: 'services' as const },
  { path: '/profile', icon: User, labelKey: 'profile' as const },
];

export const BottomNav: React.FC = () => {
  const { t } = useLanguage();
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-card/95 backdrop-blur-lg border-t border-border pb-safe">
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map(({ path, icon: Icon, labelKey }) => {
          const isActive = location.pathname === path || location.pathname.startsWith(`${path}/`);

          return (
            <NavLink
              key={path}
              to={path}
              className={cn(
                "flex flex-col items-center justify-center gap-1 py-2 px-3 rounded-xl transition-all duration-200 touch-target",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div className={cn(
                "p-1.5 rounded-xl transition-colors",
                isActive && "bg-primary/10"
              )}>
                <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span className="text-[10px] font-medium">{t(labelKey)}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
