import React, { useEffect } from 'react';
import { Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { io } from 'socket.io-client';
import { useNotifications } from '@/contexts/NotificationContext';
import { useToast } from '@/hooks/use-toast';
import { API_CONFIG } from '@/services/api';

export const MainLayout: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const { addNotification } = useNotifications();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    // Connect to socket for global events (notifications)
    const backendUrl = API_CONFIG.BASE_URL.replace('/api', '');
    const socket = io(backendUrl, { transports: ['websocket', 'polling'] });
    const token = localStorage.getItem('cropconnect_token');

    socket.on('connect', () => {
      if (token) socket.emit('authenticate', token);
      if (user.id) socket.emit('join-user', user.id); // Ensure user joins their personal room
    });

    socket.on('new-message', (data: any) => {
      // Only notify if NOT on chat page
      if (location.pathname !== '/chat' && data.message.sender !== user.id) {
        addNotification({
          type: 'message',
          title: 'New Message',
          description: data.message.content,
          link: '/chat'
        });

        toast({
          title: 'New Message',
          description: 'You received a new message',
          action: (
            <div
              className="bg-primary text-primary-foreground px-3 py-1 rounded-md text-sm font-medium cursor-pointer"
              onClick={() => navigate('/chat')}
            >
              View
            </div>
          ),
        });
      }
    });

    // Also listen for consultation events
    socket.on('new-consultation', (data: any) => {
      addNotification({
        type: 'system',
        title: 'New Consultation Request',
        description: `${data.farmerName || 'A farmer'} needs your help with ${data.cropType}`,
        link: '/dashboard'
      });
      toast({ title: 'New Consultation!', description: 'Check your dashboard for details.' });
    });

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated, user, location.pathname, addNotification, toast, navigate]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-4 md:p-6 mb-nav overflow-y-auto">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
};
