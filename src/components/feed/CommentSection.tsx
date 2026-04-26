import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export interface Comment {
  id: string;
  userName: string;
  content: string;
  createdAt: string;
}

interface CommentSectionProps {
  postId: string;
  comments: Comment[];
  onAddComment: (postId: string, content: string) => void;
}

export const CommentSection: React.FC<CommentSectionProps> = ({ postId, comments, onAddComment }) => {
  const [text, setText] = useState('');

  const handleSubmit = () => {
    if (!text.trim()) return;
    onAddComment(postId, text.trim());
    setText('');
  };

  return (
    <div className="mt-4 pt-4 border-t border-border space-y-3">
      {comments.map((c) => (
        <div key={c.id} className="flex gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-xs bg-primary/10 text-primary">
              {c.userName.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <p className="text-sm">
              <span className="font-semibold mr-2">{c.userName}</span>
              {c.content}
            </p>
            <span className="text-xs text-muted-foreground">
              {new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
      ))}
      <div className="flex gap-2 items-center">
        <Input
          placeholder="Add a comment..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          className="flex-1 h-9 text-sm"
        />
        <Button size="icon" variant="ghost" className="h-9 w-9" onClick={handleSubmit} disabled={!text.trim()}>
          <Send size={16} />
        </Button>
      </div>
    </div>
  );
};
