import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, Sparkles } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { aiApi } from '@/services/api';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  metadata?: {
    intent?: string;
    dataSource?: string;
    documentsRetrieved?: number;
  };
}

function getCurrentUser() {
  try {
    const userStr = localStorage.getItem('cropconnect_user');
    return userStr ? JSON.parse(userStr) : null;
  } catch {
    return null;
  }
}

const ROLE_INFO: Record<string, { label: string; labelHi: string; color: string }> = {
  farmer: { label: 'Farmer AI Assistant', labelHi: 'किसान AI सहायक', color: 'bg-green-500' },
  labor: { label: 'Labor AI Assistant', labelHi: 'मजदूर AI सहायक', color: 'bg-blue-500' },
  doctor: { label: 'Crop Doctor AI', labelHi: 'फसल डॉक्टर AI', color: 'bg-purple-500' },
  shop: { label: 'Shop Owner AI', labelHi: 'दुकानदार AI', color: 'bg-orange-500' },
  transporter: { label: 'Transporter AI', labelHi: 'ट्रांसपोर्टर AI', color: 'bg-red-500' }
};

// Simple markdown renderer — no external package needed
function renderMarkdown(text: string): string {
  let html = text
    // Escape HTML first
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // Headers
    .replace(/^### (.+)$/gm, '<h4 class="font-bold text-sm mt-2 mb-1">$1</h4>')
    .replace(/^## (.+)$/gm, '<h3 class="font-bold mt-2 mb-1">$1</h3>')
    .replace(/^# (.+)$/gm, '<h2 class="font-bold text-lg mt-2 mb-1">$1</h2>')
    // Bold
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/_(.+?)_/g, '<em>$1</em>')
    // Bullet lists
    .replace(/^[-*•] (.+)$/gm, '<li class="ml-4 list-disc">$1</li>')
    // Numbered lists
    .replace(/^\d+\. (.+)$/gm, '<li class="ml-4 list-decimal">$1</li>')
    // Wrap consecutive <li> in <ul>
    .replace(/(<li[^>]*>.*<\/li>\n?)+/g, (match) => `<ul class="my-1 space-y-0.5">${match}</ul>`)
    // Code inline
    .replace(/`(.+?)`/g, '<code class="bg-black/10 px-1 rounded text-xs font-mono">$1</code>')
    // Line breaks
    .replace(/\n\n/g, '</p><p class="mt-2">')
    .replace(/\n/g, '<br/>');

  return `<p>${html}</p>`;
}

const AiAdvisor: React.FC = () => {
  const { t } = useLanguage();
  const user = getCurrentUser();
  const userRole = user?.role || 'farmer';
  const roleInfo = ROLE_INFO[userRole] || ROLE_INFO.farmer;

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: `नमस्ते! 👋 मैं ${roleInfo.labelHi} हूं।\n\nHello! I'm your ${roleInfo.label}. Ask me anything about farming, services, prices, or crop health!`
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { id: Date.now().toString(), role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const response = await aiApi.chat(currentInput, history);
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.response || 'Sorry, please try again.',
        metadata: response.metadata
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error:', error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '⚠️ Connection issue. Please try again.'
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-180px)] md:h-[calc(100vh-140px)]">
      {/* Header with role badge */}
      <div className="flex items-center gap-3 mb-4">
        <h1 className="text-2xl font-bold">{t('aiAdvisor')}</h1>
        <span className={`${roleInfo.color} text-white text-xs px-3 py-1 rounded-full font-medium flex items-center gap-1`}>
          <Sparkles size={12} />
          {roleInfo.label}
        </span>
      </div>

      {/* Messages */}
      <Card className="flex-1 overflow-y-auto p-4 space-y-4 mb-4" ref={scrollRef}>
        {messages.map(message => (
          <div key={message.id} className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${message.role === 'user' ? 'bg-primary' : roleInfo.color
              }`}>
              {message.role === 'user' ? <User size={20} className="text-primary-foreground" /> : <Bot size={20} className="text-white" />}
            </div>
            <div className={`max-w-[80%] p-4 rounded-2xl ${message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
              }`}>
              {message.role === 'user' ? (
                <span className="whitespace-pre-wrap">{message.content}</span>
              ) : (
                <div
                  className="prose prose-sm max-w-none dark:prose-invert text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(message.content) }}
                />
              )}
              {message.metadata && message.metadata.documentsRetrieved && message.metadata.documentsRetrieved > 0 && (
                <div className="mt-2 text-xs opacity-50 border-t pt-1">
                  📊 {message.metadata.documentsRetrieved} records • {message.metadata.dataSource} • {message.metadata.intent}
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-3">
            <div className={`w-10 h-10 rounded-full ${roleInfo.color} flex items-center justify-center`}>
              <Bot size={20} className="text-white" />
            </div>
            <div className="bg-muted p-4 rounded-2xl">
              <Loader2 className="animate-spin" size={20} />
            </div>
          </div>
        )}
      </Card>

      {/* Input */}
      <div className="flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask anything about farming..."
          className="flex-1"
        />
        <Button variant="farmer" size="icon" onClick={handleSend} disabled={!input.trim() || isLoading}>
          <Send size={20} />
        </Button>
      </div>
    </div>
  );
};

export default AiAdvisor;
