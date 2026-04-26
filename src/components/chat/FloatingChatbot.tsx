import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2, Sparkles, Minimize2, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { API_CONFIG } from '@/services/api';

// Simple markdown to HTML converter for chat messages
function renderMarkdown(text: string): string {
  return text
    // Bold: **text**
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    // Italic: *text* (but not inside bold)
    .replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>')
    // Bullet points: * text or - text at line start
    .replace(/^[\*\-]\s+(.+)$/gm, '<li>$1</li>')
    // Wrap consecutive <li> in <ul>
    .replace(/((?:<li>.*<\/li>\n?)+)/g, '<ul class="list-disc pl-4 my-1">$1</ul>')
    // Line breaks
    .replace(/\n/g, '<br/>');
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  metadata?: {
    intent?: string;
    dataSource?: string;
    documentsRetrieved?: number;
  };
}

interface Suggestion {
  text: string;
  icon: string;
}

// Get current user from localStorage
function getCurrentUser() {
  try {
    const userStr = localStorage.getItem('cropconnect_user');
    return userStr ? JSON.parse(userStr) : null;
  } catch {
    return null;
  }
}

function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    farmer: '🌾 Farmer',
    labor: '👷 Labor',
    doctor: '🩺 Doctor',
    shop: '🏪 Shop Owner',
    transporter: '🚛 Transporter'
  };
  return labels[role] || '🌾 Farmer';
}

export const FloatingChatbot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const user = getCurrentUser();
  const userRole = user?.role || 'farmer';

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: `नमस्ते! 👋 मैं CropConnect AI हूं — आपका ${getRoleLabel(userRole)} सहायक।\nखेती और कृषि सेवाओं से जुड़ा कोई भी सवाल पूछें!\n\nHello! I'm CropConnect AI — your ${getRoleLabel(userRole)} assistant.\nAsk me anything about farming and agricultural services!`,
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchSuggestions();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen && !isMinimized && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen, isMinimized]);

  const fetchSuggestions = async () => {
    // Default role-aware suggestions
    const defaultSuggestions: Record<string, Suggestion[]> = {
      farmer: [
        { text: "Find labor for harvesting", icon: "👷" },
        { text: "गेहूं का भाव क्या है?", icon: "💰" },
        { text: "My crop has yellow leaves", icon: "🌿" },
        { text: "Book transport to mandi", icon: "🚛" },
        { text: "Find fertilizer shop", icon: "🏪" }
      ],
      labor: [
        { text: "Available farm jobs near me", icon: "🔍" },
        { text: "Show my hiring requests", icon: "📋" },
        { text: "Average daily wage?", icon: "💰" }
      ],
      doctor: [
        { text: "Recent disease reports", icon: "📊" },
        { text: "Treatment for leaf blight", icon: "💊" },
        { text: "My consultation bookings", icon: "📅" }
      ],
      shop: [
        { text: "Fertilizers in demand?", icon: "📈" },
        { text: "My order statistics", icon: "📊" },
        { text: "Farmer inquiries", icon: "🏪" }
      ],
      transporter: [
        { text: "Available delivery requests", icon: "📋" },
        { text: "My completed trips", icon: "🚛" },
        { text: "Today's earnings", icon: "💰" }
      ]
    };
    setSuggestions(defaultSuggestions[userRole] || defaultSuggestions.farmer);

    // Try to fetch from backend
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      const response = await fetch(
        `${API_CONFIG.BASE_URL}/ai/suggestions?role=${userRole}`,
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);
      const data = await response.json();
      if (data.success && data.suggestions) {
        setSuggestions(data.suggestions.slice(0, 5));
      }
    } catch {
      // Already have defaults
    }
  };

  const sendMessage = async (messageText: string) => {
    if (!messageText.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(`${API_CONFIG.BASE_URL}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageText,
          history: messages.map(m => ({ role: m.role, content: m.content })),
          userId: user?._id || user?.id || null,
          userRole: userRole
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      const data = await response.json();

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.success ? data.response : 'Sorry, I could not process your request. Please try again.',
        timestamp: new Date(),
        metadata: data.metadata
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '⚠️ Connection issue. Please check your internet and try again.\n\nTip: You can also explore the app sections directly for services, marketplace, and more.',
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleSuggestionClick = (text: string) => {
    sendMessage(text);
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-20 md:bottom-6 right-4 z-50 h-14 w-14 rounded-full shadow-lg bg-primary hover:bg-primary/90 animate-bounce-soft"
        size="icon"
      >
        <MessageCircle size={24} />
        <span className="absolute -top-1 -right-1 h-4 w-4 bg-accent rounded-full flex items-center justify-center">
          <Sparkles size={10} />
        </span>
      </Button>
    );
  }

  return (
    <div
      className={cn(
        "fixed z-50 bg-card border border-border rounded-2xl shadow-2xl transition-all duration-300 flex flex-col",
        isMinimized
          ? "bottom-20 md:bottom-6 right-4 w-72 h-14"
          : "bottom-0 md:bottom-6 right-0 md:right-4 w-full md:w-96 h-[80vh] md:h-[500px] md:rounded-2xl rounded-t-2xl rounded-b-none"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-border bg-primary text-primary-foreground rounded-t-2xl">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-primary-foreground/20 flex items-center justify-center">
            <Sparkles size={16} />
          </div>
          <div>
            <h3 className="font-semibold text-sm">CropConnect AI</h3>
            <p className="text-xs opacity-80">{getRoleLabel(userRole)} • Online</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/20"
            onClick={() => setIsMinimized(!isMinimized)}
          >
            {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/20"
            onClick={() => setIsOpen(false)}
          >
            <X size={16} />
          </Button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Messages */}
          <ScrollArea className="flex-1 p-3" ref={scrollRef}>
            <div className="space-y-3">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={cn(
                    "flex",
                    message.role === 'user' ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] p-3 rounded-2xl text-sm",
                      message.role === 'user'
                        ? "bg-primary text-primary-foreground rounded-br-md whitespace-pre-wrap"
                        : "bg-muted rounded-bl-md chat-markdown"
                    )}
                  >
                    {message.role === 'user' ? (
                      message.content
                    ) : (
                      <div dangerouslySetInnerHTML={{ __html: renderMarkdown(message.content) }} />
                    )}
                    {/* RAG metadata badge */}
                    {message.metadata && message.metadata.documentsRetrieved && message.metadata.documentsRetrieved > 0 && (
                      <div className="mt-2 text-xs opacity-60 border-t pt-1">
                        📊 {message.metadata.documentsRetrieved} records • {message.metadata.dataSource} • {message.metadata.intent}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-muted p-3 rounded-2xl rounded-bl-md">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Quick Suggestions */}
          {messages.length <= 2 && suggestions.length > 0 && (
            <div className="px-3 pb-2">
              <div className="flex flex-wrap gap-1.5">
                {suggestions.slice(0, 4).map((suggestion, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSuggestionClick(suggestion.text)}
                    className="text-xs bg-muted hover:bg-muted/80 px-2 py-1.5 rounded-full transition-colors"
                    disabled={isLoading}
                  >
                    {suggestion.icon} {suggestion.text.slice(0, 25)}{suggestion.text.length > 25 ? '...' : ''}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-3 border-t border-border">
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type your question..."
                className="flex-1 text-sm"
                disabled={isLoading}
              />
              <Button
                type="submit"
                size="icon"
                disabled={!input.trim() || isLoading}
                className="shrink-0"
              >
                <Send size={18} />
              </Button>
            </div>
          </form>
        </>
      )}
    </div>
  );
};

export default FloatingChatbot;
