import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import {
  Search, Send, MoreVertical, Phone, ExternalLink,
  ArrowLeft, Check, CheckCheck, MessageSquare, Plus,
  Loader2, RefreshCw, Wifi, WifiOff,
} from 'lucide-react';
import { useLanguage } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { chatApi, API_CONFIG } from '@/services/api';
import { io, Socket } from 'socket.io-client';

interface Message {
  _id: string;
  sender: string;
  content: string;
  createdAt: string;
  isRead: boolean;
  messageType?: string;
}

interface ChatPreview {
  _id: string;
  participant: {
    _id: string;
    name: string;
    avatar: string | null;
    phone?: string;
  };
  lastMessage: { content: string; createdAt: string };
  unreadCount: number;
}

const Chat: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [chats, setChats] = useState<ChatPreview[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatPreview | null>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showContactOptions, setShowContactOptions] = useState<ChatPreview | null>(null);
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const socketRef = useRef<Socket | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedChatRef = useRef<ChatPreview | null>(null);

  // Keep ref in sync with state so socket handlers always see latest value
  useEffect(() => {
    selectedChatRef.current = selectedChat;
  }, [selectedChat]);

  // ─── Socket.io Setup ──────────────────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem('cropconnect_token');
    if (!token) return;

    const backendUrl = API_CONFIG.BASE_URL.replace('/api', '');
    const socket = io(backendUrl, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      socket.emit('authenticate', token);
    });

    socket.on('disconnect', () => setSocketConnected(false));

    socket.on('new-message', (data: { chatId: string; message: Message }) => {
      const currentChat = selectedChatRef.current;
      // Add to messages if in that chat — also replace any temp_ optimistic message
      if (currentChat?._id === data.chatId) {
        setMessages(prev => {
          if (prev.find(m => m._id === data.message._id)) return prev;
          // Remove any temp messages from the same sender (optimistic sends)
          const filtered = prev.filter(m => !m._id.startsWith('temp_') || m.sender !== data.message.sender);
          return [...filtered, data.message];
        });
        // Mark as read
        socket.emit('mark-read', { chatId: data.chatId });
      }
      // Update chat list last message
      setChats(prev => prev.map(c => c._id === data.chatId
        ? {
          ...c,
          lastMessage: { content: data.message.content, createdAt: data.message.createdAt },
          unreadCount: currentChat?._id === data.chatId ? 0 : (c.unreadCount + 1),
        }
        : c
      ).sort((a, b) => new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime()));
    });

    socket.on('user-typing', (data: { userId: string; isTyping: boolean }) => {
      if (data.userId !== user?.id) setOtherTyping(data.isTyping);
    });

    socket.on('messages-read', () => {
      setMessages(prev => prev.map(m => ({ ...m, isRead: true })));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user?.id]);

  // Update selected chat in socket room when it changes
  useEffect(() => {
    if (!socketRef.current) return;
    if (selectedChat) {
      socketRef.current.emit('join-chat', selectedChat._id);
      socketRef.current.emit('mark-read', { chatId: selectedChat._id });
    }
  }, [selectedChat?._id]);

  // ─── Load Chats from DB ───────────────────────────────────────────────────
  const loadChats = useCallback(async () => {
    setLoadingChats(true);
    try {
      const res = await chatApi.getChats();
      if (res.success && res.data) {
        const data = res.data as any;
        const fetchedChats = data.chats || [];

        setChats(prev => {
          // Merge logic: keep any local preview chats that aren't in the fetched list yet
          const previews = prev.filter(p => p._id.startsWith('new_'));
          const merged = [...fetchedChats];

          previews.forEach(p => {
            if (!merged.find(m => m.participant._id === p.participant._id)) {
              merged.unshift(p);
            }
          });

          return merged;
        });
      }
    } catch (err) {
      console.error('Failed to load chats', err);
    } finally {
      setLoadingChats(false);
    }
  }, []);


  useEffect(() => { loadChats(); }, [loadChats]);

  // ─── Handle URL params (start chat from another page) ─────────────────────
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const userId = params.get('userId');
    const userName = params.get('userName') || 'User';
    const userPhone = params.get('phone') || '';

    if (userId && user?.id && userId !== user.id) {
      (async () => {
        try {
          const res = await chatApi.startChat(userId);
          const data = (res.data as any);
          let chatData = data?.chat || data;

          const otherParticipant = chatData.participants?.find((p: any) =>
            p._id.toString() !== user.id.toString()
          ) || chatData.participant || {
            _id: userId,
            name: userName,
            avatar: null,
            phone: userPhone
          };

          const preview: ChatPreview = {
            _id: chatData?._id || `new_${userId}`,
            participant: {
              _id: otherParticipant?._id || userId,
              name: otherParticipant?.name || userName,
              avatar: otherParticipant?.avatar || null,
              phone: otherParticipant?.phone || userPhone,
            },
            lastMessage: chatData?.lastMessage || { content: '', createdAt: new Date().toISOString() },
            unreadCount: 0,
          };

          setChats(prev => {
            const existing = prev.find(c => c._id === preview._id || c.participant._id === userId);
            if (existing) {
              return prev;
            }
            return [preview, ...prev];
          });

          setSelectedChat(preview);
        } catch (err) {
          console.error('Failed to start chat', err);
        }
        // Clean URL params using navigate to avoid full reload
        navigate('/chat', { replace: true });
      })();
    }
  }, [location.search, user?.id, navigate]);


  // ─── Load Messages ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!selectedChat) return;
    setLoadingMessages(true);
    setOtherTyping(false);

    (async () => {
      try {
        const res = await chatApi.getMessages(selectedChat._id);
        if (res.success && res.data) {
          const data = res.data as any;
          setMessages(data.messages || []);
          // Update participant info (phone etc.) from backend if available
          if (data.participant) {
            setSelectedChat(prev => prev ? {
              ...prev,
              participant: {
                ...prev.participant,
                phone: data.participant.phone || prev.participant.phone,
                name: data.participant.name || prev.participant.name,
                avatar: data.participant.avatar || prev.participant.avatar,
              }
            } : prev);
          }
        }
      } catch (err) {
        console.error('Failed to load messages', err);
        setMessages([]);
      } finally {
        setLoadingMessages(false);
      }
      // Clear unread in UI
      setChats(prev => prev.map(c =>
        c._id === selectedChat._id ? { ...c, unreadCount: 0 } : c
      ));
    })();
  }, [selectedChat?._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, otherTyping]);

  // ─── Send Message ─────────────────────────────────────────────────────────
  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedChat || sendingMessage) return;
    const content = newMessage.trim();
    setNewMessage('');
    setSendingMessage(true);

    // Optimistic add
    const tempMsg: Message = {
      _id: `temp_${Date.now()}`,
      sender: user?.id || '',
      content,
      createdAt: new Date().toISOString(),
      isRead: false,
    };
    setMessages(prev => [...prev, tempMsg]);

    try {
      if (socketRef.current?.connected) {
        socketRef.current.emit('send-message', {
          chatId: selectedChat._id,
          content,
          messageType: 'text',
        });
        // Keep temp message visible — it will be replaced when server echoes via 'new-message'
      } else {
        // REST fallback
        const res = await chatApi.sendMessage(selectedChat._id, content);
        if (res.success && res.data) {
          const data = res.data as any;
          setMessages(prev => [
            ...prev.filter(m => m._id !== tempMsg._id),
            data.message,
          ]);
          setChats(prev => prev.map(c => c._id === selectedChat._id
            ? { ...c, lastMessage: { content, createdAt: new Date().toISOString() } }
            : c
          ));
        }
      }
    } catch (err) {
      console.error('Send failed', err);
      // Remove the optimistic message on failure
      setMessages(prev => prev.filter(m => m._id !== tempMsg._id));
    } finally {
      setSendingMessage(false);
      inputRef.current?.focus();
    }
  };

  // ─── Typing Indicator ─────────────────────────────────────────────────────
  const handleTyping = (value: string) => {
    setNewMessage(value);
    if (!socketRef.current || !selectedChat) return;
    if (!isTyping) {
      setIsTyping(true);
      socketRef.current.emit('typing', { chatId: selectedChat._id, isTyping: true });
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socketRef.current?.emit('typing', { chatId: selectedChat._id, isTyping: false });
    }, 1500);
  };

  const openWhatsApp = (chat: ChatPreview) => {
    const phone = chat.participant.phone?.replace(/[^0-9]/g, '') || '';
    if (phone) {
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent('Hi from CropConnect!')}`, '_blank');
    } else {
      alert('No phone number available for WhatsApp');
    }
    setShowContactOptions(null);
  };

  const formatTime = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Yesterday';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  const filteredChats = chats.filter(c =>
    c.participant.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex h-[calc(100vh-8rem)] bg-card rounded-xl overflow-hidden border border-border">
      {/* Chat List */}
      <div className={cn('w-full md:w-80 border-r border-border flex flex-col', selectedChat && 'hidden md:flex')}>
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Messages</h2>
            <div className="flex items-center gap-2">
              {socketConnected
                ? <span title="Real-time connected"><Wifi size={14} className="text-green-500" /></span>
                : <span title="Offline mode"><WifiOff size={14} className="text-muted-foreground" /></span>
              }
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={loadChats}>
                <RefreshCw size={14} className={loadingChats ? 'animate-spin' : ''} />
              </Button>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loadingChats ? (
            <div className="flex flex-col items-center justify-center h-32 gap-2 text-muted-foreground">
              <Loader2 size={24} className="animate-spin" />
              <p className="text-sm">Loading chats...</p>
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <MessageSquare className="mx-auto mb-3 h-12 w-12 opacity-50" />
              <p className="font-medium">No conversations yet</p>
              <p className="text-sm mt-1">Start chatting from Marketplace or Services</p>
            </div>
          ) : (
            filteredChats.map(chat => (
              <div key={chat._id} className="flex items-center gap-1">
                <div
                  onClick={() => setSelectedChat(chat)}
                  className={cn(
                    'flex-1 flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/50 transition-colors border-b border-border/50',
                    selectedChat?._id === chat._id && 'bg-muted'
                  )}
                >
                  <Avatar className="w-12 h-12 shrink-0">
                    <AvatarImage src={chat.participant.avatar || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {chat.participant.name?.[0] || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-medium truncate">{chat.participant.name}</span>
                      <span className="text-xs text-muted-foreground shrink-0 ml-1">
                        {formatTime(chat.lastMessage?.createdAt || new Date().toISOString())}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-muted-foreground truncate">
                        {chat.lastMessage?.content || 'No messages yet'}
                      </p>
                      {chat.unreadCount > 0 && (
                        <Badge variant="default" className="ml-2 h-5 min-w-[20px] px-1 flex items-center justify-center rounded-full shrink-0">
                          {chat.unreadCount}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 mr-1 shrink-0" onClick={() => setShowContactOptions(chat)}>
                  <ExternalLink size={14} />
                </Button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat Window */}
      {selectedChat ? (
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setSelectedChat(null)}>
                <ArrowLeft size={20} />
              </Button>
              <Avatar>
                <AvatarImage src={selectedChat.participant.avatar || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary">
                  {selectedChat.participant.name?.[0] || '?'}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-semibold leading-tight">{selectedChat.participant.name}</h3>
                {otherTyping && (
                  <p className="text-xs text-primary animate-pulse">typing...</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1">
              {selectedChat.participant.phone && (
                <Button variant="ghost" size="icon" onClick={() => window.location.href = `tel:${selectedChat.participant.phone}`}>
                  <Phone size={18} />
                </Button>
              )}
              <Button variant="ghost" size="icon" onClick={() => setShowContactOptions(selectedChat)}>
                <ExternalLink size={18} />
              </Button>
              <Button variant="ghost" size="icon"><MoreVertical size={20} /></Button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-muted/30">
            {loadingMessages ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 size={28} className="animate-spin text-muted-foreground" />
              </div>
            ) : messages.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <MessageSquare className="mx-auto mb-3 h-12 w-12 opacity-30" />
                <p>Start your conversation!</p>
              </div>
            ) : (
              messages.map(message => {
                const isOwn = message.sender === user?.id || message.sender?.toString() === user?.id;
                return (
                  <div key={message._id} className={cn('flex', isOwn ? 'justify-end' : 'justify-start')}>
                    <div className={cn(
                      'max-w-[75%] rounded-2xl px-4 py-2 shadow-sm',
                      isOwn
                        ? 'bg-primary text-primary-foreground rounded-br-sm'
                        : 'bg-card border border-border rounded-bl-sm'
                    )}>
                      <p className="text-sm leading-relaxed break-words">{message.content}</p>
                      <div className={cn('flex items-center gap-1 justify-end mt-1', isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
                        <span className="text-[10px]">{formatTime(message.createdAt)}</span>
                        {isOwn && (message.isRead
                          ? <CheckCheck size={12} className="text-blue-300" />
                          : <Check size={12} />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            {otherTyping && (
              <div className="flex justify-start">
                <div className="bg-card border border-border rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1">
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-border">
            <div className="flex items-center gap-2">
              <Input
                ref={inputRef}
                placeholder="Type a message..."
                value={newMessage}
                onChange={e => handleTyping(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                className="flex-1"
              />
              <Button
                variant="farmer"
                size="icon"
                onClick={handleSendMessage}
                disabled={!newMessage.trim() || sendingMessage}
              >
                {sendingMessage ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center bg-muted/30">
          <div className="text-center text-muted-foreground p-6">
            <MessageSquare className="mx-auto mb-4 h-16 w-16 opacity-30" />
            <p className="text-lg font-medium">Select a conversation</p>
            <p className="text-sm mt-1 max-w-xs mx-auto">
              Choose a person from the list to start messaging or find them in the Marketplace.
            </p>
            <div className="mt-6 md:hidden">
              {/* Mobile specific help - list is technically behind him but hidden by selectedChat logic */}
              <p className="text-xs opacity-60 italic">Please select a chat from the messages list.</p>
            </div>
          </div>
        </div>
      )}


      {/* Contact Options Dialog */}
      <Dialog open={!!showContactOptions} onOpenChange={() => setShowContactOptions(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Chat Options</DialogTitle></DialogHeader>
          {showContactOptions && (
            <div className="space-y-3">
              <p className="text-center text-muted-foreground">
                How do you want to contact <strong>{showContactOptions.participant.name}</strong>?
              </p>
              <Button variant="farmer" className="w-full" onClick={() => openWhatsApp(showContactOptions)}>
                <ExternalLink size={18} className="mr-2" /> Chat on WhatsApp
              </Button>
              <Button variant="outline" className="w-full" onClick={() => { setSelectedChat(showContactOptions); setShowContactOptions(null); }}>
                <MessageSquare size={18} className="mr-2" /> Chat in App
              </Button>
              {showContactOptions.participant.phone && (
                <Button variant="outline" className="w-full" onClick={() => window.location.href = `tel:${showContactOptions.participant.phone}`}>
                  <Phone size={18} className="mr-2" /> Call
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Chat;
