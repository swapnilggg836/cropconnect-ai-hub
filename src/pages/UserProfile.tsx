import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft,
  MapPin,
  Phone,
  Mail,
  Calendar,
  UserPlus,
  UserMinus,
  MessageSquare,
  Grid,
  List,
  Star,
  Edit,
  Settings
} from 'lucide-react';
import { useLanguage } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface UserProfile {
  _id: string;
  name: string;
  email: string;
  role: string;
  phone: string;
  location: string;
  bio: string;
  avatar: string | null;
  followers: string[];
  following: string[];
  createdAt: string;
}

interface Post {
  _id: string;
  content: string;
  imageUrl: string;
  likes: number;
  comments: number;
  createdAt: string;
}

// Mock data
const mockProfile: UserProfile = {
  _id: '2',
  name: 'सुनीता देशमुख',
  email: 'sunita@example.com',
  role: 'farmer',
  phone: '+91 98765 43211',
  location: 'Nashik, Maharashtra',
  bio: 'Organic farming enthusiast. Growing vegetables and fruits for 15 years. 🌱',
  avatar: null,
  followers: ['1', '3', '4', '5', '6'],
  following: ['1', '7', '8'],
  createdAt: '2023-01-15'
};

const mockPosts: Post[] = [
  {
    _id: '1',
    content: 'आज की टमाटर की फसल! 🍅',
    imageUrl: 'https://images.unsplash.com/photo-1546470427-e26264be0b0d?w=400',
    likes: 45,
    comments: 12,
    createdAt: new Date().toISOString()
  },
  {
    _id: '2',
    content: 'ऑर्गेनिक खेती का नया तरीका',
    imageUrl: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=400',
    likes: 89,
    comments: 23,
    createdAt: new Date(Date.now() - 86400000).toISOString()
  },
  {
    _id: '3',
    content: 'ड्रिप इरिगेशन सिस्टम लगाया',
    imageUrl: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400',
    likes: 156,
    comments: 34,
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
  }
];

const UserProfilePage: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);

  const isOwnProfile = currentUser?.id === userId;

  useEffect(() => {
    // Simulate API call
    const fetchProfile = async () => {
      setIsLoading(true);
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Use mock data or current user data
      if (isOwnProfile && currentUser) {
        setProfile({
          _id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          role: currentUser.role,
          phone: currentUser.phone || '',
          location: currentUser.location || '',
          bio: 'Your bio here',
          avatar: currentUser.avatar,
          followers: ['2', '3'],
          following: ['2', '4', '5'],
          createdAt: '2024-01-01'
        });
        setFollowersCount(2);
        setFollowingCount(3);
      } else {
        setProfile(mockProfile);
        setIsFollowing(mockProfile.followers.includes(currentUser?.id || ''));
        setFollowersCount(mockProfile.followers.length);
        setFollowingCount(mockProfile.following.length);
      }
      
      setPosts(mockPosts);
      setIsLoading(false);
    };

    fetchProfile();
  }, [userId, currentUser, isOwnProfile]);

  const handleFollowToggle = async () => {
    if (!profile) return;
    
    setIsFollowing(!isFollowing);
    setFollowersCount(prev => isFollowing ? prev - 1 : prev + 1);
    
    toast({
      title: isFollowing ? 'Unfollowed' : 'Following',
      description: isFollowing 
        ? `You unfollowed ${profile.name}`
        : `You are now following ${profile.name}`,
    });
  };

  const handleMessage = () => {
    navigate('/chat');
  };

  const getRoleBadgeColor = (role: string) => {
    const colors: Record<string, string> = {
      farmer: 'bg-green-500/10 text-green-600 border-green-500/20',
      labor: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
      doctor: 'bg-red-500/10 text-red-600 border-red-500/20',
      shop: 'bg-orange-500/10 text-orange-600 border-orange-500/20'
    };
    return colors[role] || 'bg-gray-500/10 text-gray-600';
  };

  if (isLoading || !profile) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-20">
      {/* Back Button */}
      <Button 
        variant="ghost" 
        size="icon" 
        className="mb-4"
        onClick={() => navigate(-1)}
      >
        <ArrowLeft size={20} />
      </Button>

      {/* Profile Header */}
      <Card className="mb-6 overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-primary/20 via-primary/10 to-accent/20" />
        <CardContent className="relative pt-0 pb-6">
          <div className="flex flex-col md:flex-row md:items-end gap-4 -mt-16">
            {/* Avatar */}
            <Avatar className="w-32 h-32 border-4 border-background shadow-lg">
              <AvatarImage src={profile.avatar || undefined} />
              <AvatarFallback className="text-4xl bg-primary/10 text-primary">
                {profile.name[0]}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 mt-4 md:mt-0">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold">{profile.name}</h1>
                    <Badge variant="outline" className={getRoleBadgeColor(profile.role)}>
                      {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground mt-1">{profile.bio}</p>
                </div>
                
                {/* Actions */}
                <div className="flex gap-2">
                  {isOwnProfile ? (
                    <>
                      <Button variant="outline">
                        <Edit size={18} className="mr-2" />
                        Edit Profile
                      </Button>
                      <Button variant="ghost" size="icon">
                        <Settings size={20} />
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button 
                        variant={isFollowing ? 'outline' : 'farmer'}
                        onClick={handleFollowToggle}
                      >
                        {isFollowing ? (
                          <>
                            <UserMinus size={18} className="mr-2" />
                            Unfollow
                          </>
                        ) : (
                          <>
                            <UserPlus size={18} className="mr-2" />
                            Follow
                          </>
                        )}
                      </Button>
                      <Button variant="outline" onClick={handleMessage}>
                        <MessageSquare size={18} className="mr-2" />
                        Message
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          {/* Stats */}
          <div className="flex gap-8 mt-6 pt-6 border-t border-border">
            <div className="text-center">
              <div className="text-2xl font-bold">{posts.length}</div>
              <div className="text-sm text-muted-foreground">Posts</div>
            </div>
            <div className="text-center cursor-pointer hover:text-primary">
              <div className="text-2xl font-bold">{followersCount}</div>
              <div className="text-sm text-muted-foreground">Followers</div>
            </div>
            <div className="text-center cursor-pointer hover:text-primary">
              <div className="text-2xl font-bold">{followingCount}</div>
              <div className="text-sm text-muted-foreground">Following</div>
            </div>
          </div>
          
          {/* Info */}
          <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted-foreground">
            {profile.location && (
              <div className="flex items-center gap-1">
                <MapPin size={14} />
                {profile.location}
              </div>
            )}
            {profile.phone && (
              <div className="flex items-center gap-1">
                <Phone size={14} />
                {profile.phone}
              </div>
            )}
            <div className="flex items-center gap-1">
              <Calendar size={14} />
              Joined {new Date(profile.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content Tabs */}
      <Tabs defaultValue="posts">
        <TabsList>
          <TabsTrigger value="posts">Posts</TabsTrigger>
          <TabsTrigger value="products">Products</TabsTrigger>
          {isOwnProfile && <TabsTrigger value="saved">Saved</TabsTrigger>}
        </TabsList>

        <TabsContent value="posts" className="mt-6">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {posts.map((post) => (
              <div 
                key={post._id} 
                className="aspect-square relative rounded-xl overflow-hidden group cursor-pointer"
              >
                <img 
                  src={post.imageUrl} 
                  alt={post.content}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 text-white">
                  <div className="flex items-center gap-1">
                    <Star size={18} fill="white" />
                    {post.likes}
                  </div>
                  <div className="flex items-center gap-1">
                    <MessageSquare size={18} />
                    {post.comments}
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          {posts.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No posts yet
            </div>
          )}
        </TabsContent>

        <TabsContent value="products" className="mt-6">
          <div className="text-center py-12 text-muted-foreground">
            No products listed
          </div>
        </TabsContent>

        {isOwnProfile && (
          <TabsContent value="saved" className="mt-6">
            <div className="text-center py-12 text-muted-foreground">
              No saved items
            </div>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default UserProfilePage;
