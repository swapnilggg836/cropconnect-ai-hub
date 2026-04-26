import React, { useState } from 'react';
import { Heart, MessageCircle, Share2, MapPin, MoreHorizontal, Play, Link2, Copy } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { CommentSection, Comment } from './CommentSection';
import { useToast } from '@/hooks/use-toast';

interface Post {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string | null;
  type: 'image' | 'video';
  content: string;
  mediaUrl: string;
  likes: number;
  comments: number;
  shares: number;
  location: string;
  createdAt: string;
  isLiked: boolean;
}

interface FeedPostProps {
  post: Post;
  onLike: (postId: string) => void;
  className?: string;
  style?: React.CSSProperties;
}

export const FeedPost: React.FC<FeedPostProps> = ({ post, onLike, className, style }) => {
  const [showComments, setShowComments] = useState(false);
  const [commentsList, setCommentsList] = useState<Comment[]>([]);
  const [commentCount, setCommentCount] = useState(post.comments);
  const [shareCount, setShareCount] = useState(post.shares);
  const { toast } = useToast();

  const formatNumber = (num: number) => {
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toString();
  };

  const handleAddComment = (postId: string, content: string) => {
    const newComment: Comment = {
      id: Date.now().toString(),
      userName: 'You',
      content,
      createdAt: new Date().toISOString(),
    };
    setCommentsList(prev => [...prev, newComment]);
    setCommentCount(prev => prev + 1);
  };

  const handleShare = async () => {
    const shareData = {
      title: `Post by ${post.userName}`,
      text: post.content,
      url: window.location.origin + `/feed?post=${post.id}`,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareCount(prev => prev + 1);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        setShareCount(prev => prev + 1);
        toast({ title: 'Link Copied!', description: 'Post link copied to clipboard' });
      }
    } catch {
      // User cancelled share
    }
  };

  return (
    <Card className={cn("overflow-hidden scroll-snap-start", className)} style={style}>
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 border-2 border-primary">
            <AvatarImage src={post.userAvatar || undefined} />
            <AvatarFallback className="bg-primary text-primary-foreground">{post.userName.charAt(0)}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-semibold text-sm">{post.userName}</p>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin size={12} />
              <span>{post.location}</span>
            </div>
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal size={18} /></Button>
      </div>

      {/* Media */}
      <div className="relative aspect-[4/5] bg-muted">
        {post.mediaUrl && !post.mediaUrl.startsWith('blob:') ? (
          <img
            src={post.mediaUrl}
            alt={post.content}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              img.src = 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800';
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-muted text-muted-foreground">
            <span className="text-4xl">🌾</span>
          </div>
        )}
        {post.type === 'video' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
            <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center">
              <Play size={24} className="text-foreground ml-1" fill="currentColor" />
            </div>
          </div>
        )}
        <button className="absolute inset-0" onDoubleClick={() => !post.isLiked && onLike(post.id)} />
      </div>

      {/* Actions */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-4">
            <button onClick={() => onLike(post.id)} className="flex items-center gap-1.5 touch-target">
              <Heart size={26} className={cn("transition-all active:scale-125", post.isLiked ? "text-destructive fill-destructive" : "text-foreground")} />
              <span className="text-sm font-medium">{formatNumber(post.likes)}</span>
            </button>
            <button onClick={() => setShowComments(!showComments)} className="flex items-center gap-1.5 touch-target">
              <MessageCircle size={24} />
              <span className="text-sm font-medium">{formatNumber(commentCount)}</span>
            </button>
            <button onClick={handleShare} className="flex items-center gap-1.5 touch-target">
              <Share2 size={22} />
              <span className="text-sm font-medium">{formatNumber(shareCount)}</span>
            </button>
          </div>
        </div>

        <p className="text-sm">
          <span className="font-semibold mr-2">{post.userName}</span>
          {post.content}
        </p>

        {commentCount > 0 && !showComments && (
          <button onClick={() => setShowComments(true)} className="text-sm text-muted-foreground mt-2">
            View all {commentCount} comments
          </button>
        )}

        {showComments && (
          <CommentSection postId={post.id} comments={commentsList} onAddComment={handleAddComment} />
        )}
      </div>
    </Card>
  );
};
