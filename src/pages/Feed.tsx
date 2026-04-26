import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Plus, Camera, Image, X, Send, RefreshCw, ImageOff } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { FeedPost } from '@/components/feed/FeedPost';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { feedApi, mockPosts } from '@/services/api';
import { LoadingState, ErrorState, EmptyState } from '@/components/common/ConnectionStatus';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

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

const Feed: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newPostContent, setNewPostContent] = useState('');
  const [selectedMedia, setSelectedMedia] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [usingMockData, setUsingMockData] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchPosts = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await feedApi.getPosts(1);

      if (result.success && result.data) {
        // Transform backend data to match our Post interface
        const postsArray = Array.isArray(result.data) ? result.data : [];
        const transformedPosts = postsArray.map((post: {
          _id?: string;
          id?: string;
          user?: { _id?: string; name?: string; avatar?: string | null };
          userId?: string;
          userName?: string;
          userAvatar?: string | null;
          videoUrl?: string;
          imageUrl?: string;
          mediaUrl?: string;
          content?: string;
          text?: string;
          likesCount?: number;
          likes?: number | string[];
          commentsCount?: number;
          comments?: number | string[];
          sharesCount?: number;
          shares?: number;
          location?: string;
          createdAt?: string;
          isLiked?: boolean;
        }) => ({
          id: post._id || post.id || '',
          userId: post.user?._id || post.userId || '',
          userName: post.user?.name || post.userName || 'Anonymous',
          userAvatar: post.user?.avatar || post.userAvatar || null,
          type: (post.videoUrl ? 'video' : 'image') as 'video' | 'image',
          content: post.content || post.text || '',
          mediaUrl: post.imageUrl || post.videoUrl || post.mediaUrl || '',
          likes: post.likesCount || (Array.isArray(post.likes) ? post.likes.length : post.likes) || 0,
          comments: post.commentsCount || (Array.isArray(post.comments) ? post.comments.length : post.comments) || 0,
          shares: post.sharesCount || post.shares || 0,
          location: post.location || '',
          createdAt: post.createdAt || new Date().toISOString(),
          isLiked: post.isLiked || false,
        }));

        setPosts(transformedPosts);
        setUsingMockData(false);
      } else {
        // Use mock data as fallback
        setPosts(mockPosts);
        setUsingMockData(true);
      }
    } catch (err) {
      console.error('Failed to fetch posts:', err);
      setPosts(mockPosts);
      setUsingMockData(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleLike = useCallback(async (postId: string) => {
    // Optimistic update
    setPosts(prev => prev.map(post =>
      post.id === postId
        ? { ...post, isLiked: !post.isLiked, likes: post.isLiked ? post.likes - 1 : post.likes + 1 }
        : post
    ));

    try {
      await feedApi.likePost(postId);
    } catch (error) {
      // Revert on error
      setPosts(prev => prev.map(post =>
        post.id === postId
          ? { ...post, isLiked: !post.isLiked, likes: post.isLiked ? post.likes + 1 : post.likes - 1 }
          : post
      ));
    }
  }, []);

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Try to upload to backend first
    try {
      const apiUrl = localStorage.getItem('cropconnect_api_url') || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
      const formData = new FormData();
      formData.append('image', file);
      const response = await fetch(`${apiUrl}/upload/image`, {
        method: 'POST',
        body: formData,
      });
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.url) {
          setSelectedMedia(result.url);
          return;
        }
      }
    } catch {
      // Fallback to blob URL for preview only
    }
    // Fallback: blob URL (preview only, won't persist)
    const url = URL.createObjectURL(file);
    setSelectedMedia(url);
  };

  const handleCreatePost = async () => {
    if (!newPostContent.trim()) return;

    setIsSubmitting(true);

    try {
      const result = await feedApi.createPost({
        content: newPostContent,
        imageUrl: selectedMedia || undefined,
        location: user?.location || 'Unknown Location',
      });

      if (result.success && result.data) {
        // Add the new post from server
        const responseData = result.data as {
          _id?: string;
          user?: { _id?: string; name?: string };
        };
        const newPost: Post = {
          id: responseData._id || Date.now().toString(),
          userId: responseData.user?._id || '1',
          userName: responseData.user?.name || 'You',
          userAvatar: null,
          type: 'image',
          content: newPostContent,
          mediaUrl: selectedMedia || 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800',
          likes: 0,
          comments: 0,
          shares: 0,
          location: 'Your Location',
          createdAt: new Date().toISOString(),
          isLiked: false,
        };

        setPosts(prev => [newPost, ...prev]);
        toast({
          title: 'Post Created!',
          description: 'Your post is now visible to others.',
        });
      } else {
        // Still add locally for demo
        const newPost: Post = {
          id: Date.now().toString(),
          userId: '1',
          userName: 'You',
          userAvatar: null,
          type: 'image',
          content: newPostContent,
          mediaUrl: selectedMedia || 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800',
          likes: 0,
          comments: 0,
          shares: 0,
          location: 'Your Location',
          createdAt: new Date().toISOString(),
          isLiked: false,
        };

        setPosts(prev => [newPost, ...prev]);
        toast({
          title: 'Post Created (Demo Mode)',
          description: 'Backend is offline. Post saved locally.',
          variant: 'default',
        });
      }

      setNewPostContent('');
      setSelectedMedia(null);
      setIsCreateOpen(false);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create post. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto pb-20 px-4 sm:px-0">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-lg pb-4 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">{t('feed')}</h1>
            {usingMockData && (
              <span className="text-xs text-muted-foreground">Demo Mode</span>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="icon" onClick={fetchPosts}>
              <RefreshCw className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button variant="farmer" size="icon">
                  <Plus size={22} />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md bg-card">
                <DialogHeader>
                  <DialogTitle>{t('createPost')}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <Textarea
                    placeholder="What's happening in your farm?"
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                    className="min-h-[120px] resize-none"
                  />

                  {selectedMedia && (
                    <div className="relative">
                      <img
                        src={selectedMedia}
                        alt="Preview"
                        className="w-full h-48 object-cover rounded-xl"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-8 w-8"
                        onClick={() => setSelectedMedia(null)}
                      >
                        <X size={16} />
                      </Button>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageSelect}
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-10 w-10"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Image size={18} />
                      </Button>
                      <Button
                        variant="ghost" size="sm" className="gap-2"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Camera size={18} className="text-secondary" />
                        Photo
                      </Button>
                    </div>
                    <Button
                      variant="farmer"
                      onClick={handleCreatePost}
                      disabled={!newPostContent.trim() || isSubmitting}
                    >
                      {isSubmitting ? (
                        <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Send size={18} className="mr-2" />
                      )}
                      {t('submit')}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <LoadingState message="Loading posts..." />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={fetchPosts}
        />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={<ImageOff className="h-12 w-12" />}
          title="No Posts Yet"
          description="Be the first to share something with the farming community!"
          action={
            <Button variant="farmer" onClick={() => setIsCreateOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Post
            </Button>
          }
        />
      ) : (
        <div ref={feedRef} className="space-y-4 scroll-snap-y scrollbar-hide">
          {posts.map((post, index) => (
            <FeedPost
              key={post.id}
              post={post}
              onLike={handleLike}
              className="animate-fade-in"
              style={{ animationDelay: `${index * 100}ms` }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Feed;
