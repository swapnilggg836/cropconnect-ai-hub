import React, { useState, useEffect, useCallback } from 'react';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import { useNavigate } from 'react-router-dom';
import {
  Plus, Search, Filter, Grid, List, MapPin, Heart, MessageSquare, RefreshCw, Package, Loader2, Phone, ExternalLink
} from 'lucide-react';
import { useLanguage } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { universalPostsApi } from '@/services/api';
import { LoadingState, ErrorState, EmptyState } from '@/components/common/ConnectionStatus';
import { useNotifications } from '@/contexts/NotificationContext';

const CATEGORIES: Record<string, string[]> = {
  vegetables: ['Tomato', 'Onion', 'Potato', 'Cabbage', 'Cauliflower', 'Brinjal', 'Spinach', 'Carrot'],
  fruits: ['Mango', 'Banana', 'Apple', 'Grapes', 'Orange', 'Pomegranate', 'Guava', 'Papaya'],
  grains: ['Wheat', 'Rice', 'Maize', 'Bajra', 'Jowar', 'Ragi', 'Barley', 'Oats'],
  pulses: ['Chana', 'Toor', 'Moong', 'Urad', 'Masoor', 'Rajma', 'Soybean', 'Groundnut'],
  seeds: ['Vegetable Seeds', 'Flower Seeds', 'Grain Seeds', 'Hybrid Seeds', 'Organic Seeds'],
  fertilizers: ['Urea', 'DAP', 'NPK', 'Organic', 'Vermicompost', 'Bio Fertilizer'],
  equipment: ['Tractor', 'Cultivator', 'Plough', 'Sprayer', 'Harvester', 'Pump', 'Drip Irrigation'],
  livestock: ['Cow', 'Buffalo', 'Goat', 'Poultry', 'Fish Fingerlings'],
  dairy: ['Milk', 'Curd', 'Ghee', 'Paneer'],
  organic: ['Organic Vegetables', 'Organic Grains', 'Organic Fruits'],
  land: ['Agricultural Land', 'Plot', 'Farmhouse'],
  transport: ['Local', 'Mandi', 'Interstate'],
  labor: ['Harvesting', 'Planting', 'Spraying', 'Loading'],
};

interface Product {
  _id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  priceType?: string;
  unit: string;
  quantity: number;
  images: Array<{ url: string; caption?: string }> | string[];
  location: { city: string; state: string };
  user: { _id: string; name: string; avatar: string | null; phone?: string };
  isNegotiable?: boolean;
  views: number;
  saves?: string[];
  interests?: Array<{ user: string; message: string }>;
  createdAt: string;
  postType?: string;
  status?: string;
  phone?: string;
  whatsappEnabled?: boolean;
}

const mockProducts: Product[] = [
  {
    _id: '1', title: 'Fresh Organic Tomatoes', description: 'Naturally grown tomatoes without pesticides.', category: 'vegetables-tomato', price: 40, unit: 'kg', quantity: 500,
    images: [{ url: 'https://images.unsplash.com/photo-1546470427-e26264be0b0d?w=400' }],
    location: { city: 'Pune', state: 'Maharashtra' }, user: { _id: '1', name: 'राजेश पाटील', avatar: null, phone: '+919876543210' },
    isNegotiable: true, views: 234, saves: [], createdAt: new Date().toISOString(), whatsappEnabled: true, phone: '+919876543210'
  },
  {
    _id: '2', title: 'Premium Wheat - 2024 Harvest', description: 'High quality wheat from recent harvest.', category: 'grains-wheat', price: 2200, unit: 'quintal', quantity: 50,
    images: [{ url: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400' }],
    location: { city: 'Nashik', state: 'Maharashtra' }, user: { _id: '2', name: 'सुनीता देशमुख', avatar: null, phone: '+919876543211' },
    isNegotiable: true, views: 567, saves: ['3'], createdAt: new Date().toISOString(), whatsappEnabled: true, phone: '+919876543211'
  },
  {
    _id: '3', title: 'Tractor for Rent - JD 5050D', description: 'Well maintained tractor available for rent.', category: 'equipment-tractor', price: 800, unit: 'hour', quantity: 1, postType: 'rent',
    images: [{ url: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=400' }],
    location: { city: 'Nagpur', state: 'Maharashtra' }, user: { _id: '3', name: 'अमित शर्मा', avatar: null, phone: '+919876543212' },
    isNegotiable: false, views: 189, saves: [], createdAt: new Date().toISOString(), whatsappEnabled: true, phone: '+919876543212'
  },
  {
    _id: '4', title: 'Experienced Harvester Available', description: '10 years experience in crop harvesting.', category: 'labor-harvesting', price: 500, unit: 'day', quantity: 1, postType: 'labor',
    images: [{ url: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=400' }],
    location: { city: 'Satara', state: 'Maharashtra' }, user: { _id: '4', name: 'गणेश भोसले', avatar: null, phone: '+919876543213' },
    isNegotiable: true, views: 345, saves: ['1', '2'], createdAt: new Date().toISOString(), whatsappEnabled: true, phone: '+919876543213'
  },
];

const Marketplace: React.FC = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { addNotification } = useNotifications();

  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usingMockData, setUsingMockData] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPostType, setSelectedPostType] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [contactDialog, setContactDialog] = useState<Product | null>(null);

  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const filters: any = {};
      if (selectedCategory !== 'all') filters.category = selectedCategory;
      if (selectedPostType !== 'all') filters.postType = selectedPostType;
      if (searchQuery) filters.search = searchQuery;
      const result = await universalPostsApi.getPosts(filters);
      if (result.success && result.data) {
        const responseData = result.data as any;
        const postsData = responseData?.posts || (Array.isArray(responseData) ? responseData : []);
        // Always show DB data — even if empty (don't fall back to mock)
        setProducts(Array.isArray(postsData) ? postsData : []);
        setUsingMockData(false);
      } else {
        // API failed — fall back to mock
        console.warn('API error, using mock:', result.error);
        setProducts(mockProducts);
        setUsingMockData(true);
      }
    } catch (err) {
      // Network error — fall back to mock
      console.warn('Marketplace fetch error:', err);
      setProducts(mockProducts);
      setUsingMockData(true);
    } finally {
      setIsLoading(false);
    }
  }, [selectedCategory, selectedPostType, searchQuery]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); fetchProducts(); };

  const handleInterest = async (productId: string) => {
    const product = products.find(p => p._id === productId);
    setProducts(prev => prev.map(p => {
      if (p._id === productId) {
        const userId = 'current-user';
        const isSaved = p.saves?.includes(userId);
        return { ...p, saves: isSaved ? (p.saves || []).filter(id => id !== userId) : [...(p.saves || []), userId] };
      }
      return p;
    }));
    if (product) {
      addNotification({ type: 'like', title: 'Product Liked', description: `You liked "${product.title}"`, link: '/marketplace' });
    }
    toast({ title: 'Saved!', description: 'Product added to your saved items' });
  };

  const handleContactSeller = (product: Product) => {
    setContactDialog(product);
  };

  const openWhatsApp = (product: Product) => {
    const phone = product.phone || product.user.phone || '';
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const message = encodeURIComponent(`Hi, I'm interested in your product "${product.title}" listed on CropConnect for ₹${product.price}/${product.unit}. Is it still available?`);
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
    addNotification({ type: 'message', title: 'WhatsApp Contact', description: `You contacted ${product.user.name} about "${product.title}"` });
  };

  const startChat = (product: Product) => {
    addNotification({ type: 'message', title: 'Chat Started', description: `Chat with ${product.user.name} about "${product.title}"` });
    navigate(`/chat?userId=${product.user._id}&userName=${encodeURIComponent(product.user.name)}&phone=${encodeURIComponent(product.user.phone || product.phone || '')}`);
  };

  const getCategoryLabel = (category: string) => {
    const parts = category.split('-');
    return parts[parts.length - 1].charAt(0).toUpperCase() + parts[parts.length - 1].slice(1);
  };

  const getImageUrl = (product: Product) => {
    if (product.images && product.images.length > 0) {
      const firstImage = product.images[0];
      if (typeof firstImage === 'string') return firstImage;
      if (firstImage.url) return firstImage.url;
    }
    return 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=400';
  };

  const getPostTypeBadge = (postType?: string) => {
    switch (postType) {
      case 'rent': return <Badge className="bg-blue-500">🔄 Rent</Badge>;
      case 'service': return <Badge className="bg-purple-500">🛠️ Service</Badge>;
      case 'labor': return <Badge className="bg-orange-500">👷 Labor</Badge>;
      default: return null;
    }
  };

  const filteredProducts = products.filter(product => {
    const title = (product.title || '').toString();
    const desc = (product.description || '').toString();
    const matchesSearch = title.toLowerCase().includes(searchQuery.toLowerCase()) || desc.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || (product.category || '').startsWith(selectedCategory);
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-7xl mx-auto pb-20 px-4">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-lg pb-4 mb-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl font-bold">{t('marketplace')}</h1>
            <p className="text-muted-foreground text-sm">
              Buy, sell, rent & find services
              {usingMockData && <span className="ml-2 text-xs">(Demo Mode)</span>}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="icon" onClick={fetchProducts}>
              <RefreshCw className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
            <Button variant="farmer" onClick={() => navigate('/marketplace/create')}>
              <Plus size={20} className="mr-2" />
              <span className="hidden sm:inline">Post Anything</span>
              <span className="sm:hidden">Post</span>
            </Button>
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
            <Input placeholder="Search products, services, labor..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full sm:w-48">
              <Filter size={16} className="mr-2" />
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent className="bg-background max-h-60">
              <SelectItem value="all">All Categories</SelectItem>
              {Object.keys(CATEGORIES).map(cat => (
                <SelectItem key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex gap-2">
            <Button type="button" variant={viewMode === 'grid' ? 'default' : 'outline'} size="icon" onClick={() => setViewMode('grid')}><Grid size={18} /></Button>
            <Button type="button" variant={viewMode === 'list' ? 'default' : 'outline'} size="icon" onClick={() => setViewMode('list')}><List size={18} /></Button>
          </div>
        </form>

        {/* Post Type Filter Tabs */}
        <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-hide">
          {[
            { id: 'all', label: 'All', icon: '📋' },
            { id: 'sell', label: 'Sell', icon: '🛒' },
            { id: 'rent', label: 'Rent', icon: '🔄' },
            { id: 'service', label: 'Service', icon: '🛠️' },
            { id: 'labor', label: 'Labor', icon: '👷' },
          ].map(type => (
            <button
              key={type.id}
              onClick={() => setSelectedPostType(type.id)}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${selectedPostType === type.id
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
            >
              <span>{type.icon}</span> {type.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <LoadingState message="Loading products..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchProducts} />
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          icon={<Package className="h-12 w-12" />}
          title="No Products Found"
          description={searchQuery ? `No products match "${searchQuery}"` : "Be the first to list!"}
          action={<Button variant="farmer" onClick={() => navigate('/marketplace/create')}><Plus className="h-4 w-4 mr-2" />Post Anything</Button>}
        />
      ) : (
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4' : 'space-y-4'}>
          {filteredProducts.map((product) => (
            <Card key={product._id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <div className={viewMode === 'list' ? 'flex' : ''}>
                <div className={viewMode === 'list' ? 'w-32 sm:w-48 flex-shrink-0' : ''}>
                  <div className="aspect-square relative">
                    <img src={getImageUrl(product)} alt={product.title} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=400'; }} />
                    <Badge className="absolute top-2 left-2 bg-primary/90">{getCategoryLabel(product.category)}</Badge>
                    {getPostTypeBadge(product.postType) && <div className="absolute top-2 right-2">{getPostTypeBadge(product.postType)}</div>}
                    {!product.postType && (product.isNegotiable || product.priceType === 'negotiable') && (
                      <Badge variant="secondary" className="absolute top-2 right-2">Negotiable</Badge>
                    )}
                  </div>
                </div>
                <CardContent className={`p-4 ${viewMode === 'list' ? 'flex-1' : ''}`}>
                  <h3 className="font-semibold text-lg mb-1 line-clamp-1">{product.title}</h3>
                  <p className="text-muted-foreground text-sm mb-2 line-clamp-2">{product.description}</p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                    <MapPin size={14} />
                    <span>{product.location.city}, {product.location.state}</span>
                  </div>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="text-2xl font-bold text-primary">₹{product.price}</span>
                      <span className="text-muted-foreground">/{product.unit}</span>
                    </div>
                    {product.quantity > 1 && (
                      <span className="text-sm text-muted-foreground">{product.quantity} {product.unit}</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                        {(product.user?.name || 'U').charAt(0)}
                      </div>
                      <span className="text-sm font-medium truncate max-w-[100px]">{product.user?.name || 'Unknown'}</span>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleInterest(product._id)}>
                        <Heart size={16} className={product.saves?.includes('current-user') ? 'fill-red-500 text-red-500' : ''} />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleContactSeller(product)}>
                        <Phone size={16} />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => startChat(product)}>
                        <MessageSquare size={16} />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Contact Seller Dialog */}
      <Dialog open={!!contactDialog} onOpenChange={() => setContactDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Contact Seller</DialogTitle>
          </DialogHeader>
          {contactDialog && (
            <div className="space-y-4">
              <div className="text-center p-4 bg-muted rounded-lg">
                <p className="font-semibold text-lg">{contactDialog.user.name}</p>
                <p className="text-sm text-muted-foreground">Selling: {contactDialog.title}</p>
                <p className="text-xl font-bold text-primary mt-2">₹{contactDialog.price}/{contactDialog.unit}</p>
              </div>
              <Button variant="farmer" className="w-full" onClick={() => { openWhatsApp(contactDialog); setContactDialog(null); }}>
                <ExternalLink size={18} className="mr-2" />
                Chat on WhatsApp
              </Button>
              <Button variant="outline" className="w-full" onClick={() => { startChat(contactDialog); setContactDialog(null); }}>
                <MessageSquare size={18} className="mr-2" />
                Chat in App
              </Button>
              {(contactDialog.phone || contactDialog.user.phone) && (
                <Button variant="outline" className="w-full" onClick={() => { window.location.href = `tel:${contactDialog.phone || contactDialog.user.phone}`; }}>
                  <Phone size={18} className="mr-2" />
                  Call {contactDialog.phone || contactDialog.user.phone}
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

const WrappedMarketplace: React.FC = () => (
  <ErrorBoundary>
    <Marketplace />
  </ErrorBoundary>
);

export default WrappedMarketplace;
