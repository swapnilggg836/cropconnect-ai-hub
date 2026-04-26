import React from 'react';
import { Bell, Check, Trash2, Heart, MessageSquare, Briefcase, UserPlus, Info } from 'lucide-react';
import { useNotifications, Notification } from '@/contexts/NotificationContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

const getIcon = (type: Notification['type']) => {
  switch (type) {
    case 'like': return <Heart size={16} className="text-red-500" />;
    case 'message': return <MessageSquare size={16} className="text-blue-500" />;
    case 'booking': return <Briefcase size={16} className="text-green-500" />;
    case 'hire': return <Briefcase size={16} className="text-orange-500" />;
    case 'follow': return <UserPlus size={16} className="text-purple-500" />;
    default: return <Info size={16} className="text-muted-foreground" />;
  }
};

const formatTime = (date: string) => {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

export const NotificationBell: React.FC = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll } = useNotifications();

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell size={20} />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center rounded-full text-xs">
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:w-96">
        <SheetHeader>
          <div className="flex items-center justify-between">
            <SheetTitle>Notifications</SheetTitle>
            <div className="flex gap-2">
              {unreadCount > 0 && (
                <Button variant="ghost" size="sm" onClick={markAllAsRead}>
                  <Check size={14} className="mr-1" /> Read all
                </Button>
              )}
              {notifications.length > 0 && (
                <Button variant="ghost" size="sm" onClick={clearAll}>
                  <Trash2 size={14} className="mr-1" /> Clear
                </Button>
              )}
            </div>
          </div>
        </SheetHeader>
        
        <div className="mt-4 space-y-2 max-h-[calc(100vh-8rem)] overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Bell size={48} className="mx-auto mb-4 opacity-50" />
              <p>No notifications yet</p>
            </div>
          ) : (
            notifications.map(notif => (
              <div
                key={notif.id}
                onClick={() => markAsRead(notif.id)}
                className={cn(
                  "flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors",
                  notif.isRead ? "bg-background" : "bg-primary/5 border border-primary/10"
                )}
              >
                <div className="mt-0.5">{getIcon(notif.type)}</div>
                <div className="flex-1 min-w-0">
                  <p className={cn("text-sm font-medium", !notif.isRead && "text-primary")}>{notif.title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2">{notif.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatTime(notif.createdAt)}</p>
                </div>
                {!notif.isRead && <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />}
              </div>
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
