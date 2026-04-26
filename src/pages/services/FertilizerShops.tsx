import React, { useState, useEffect } from 'react';
import { Search, Star, Phone, MapPin, Clock, Package, UserPlus, MessageCircle, Store, ShoppingCart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useNotifications } from '@/contexts/NotificationContext';
import { API_CONFIG, mockShops } from '@/services/api';

const STORAGE_KEY = 'cropconnect_shops';

const FertilizerShops: React.FC = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { addNotification } = useNotifications();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [shops, setShops] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Registration Form
  const [regForm, setRegForm] = useState({
    name: '', ownerName: '', type: 'general', address: '', city: '', state: '', phone: '', products: '', description: ''
  });

  // Order/Request Form
  const [orderDialog, setOrderDialog] = useState<any>(null);
  const [orderForm, setOrderForm] = useState({ items: '', note: '' });
  const [ordering, setOrdering] = useState(false);

  useEffect(() => { fetchShops(); }, []);

  const fetchShops = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/shop-profiles`);
      const data = await res.json();
      if (data.success && data.shops?.length > 0) {
        // Map backend data to UI structure if needed, or use directly
        // Backend: { _id, shopName, shopType, location: {address, city...}, rating... }
        // Frontend expects: { id, name, type, location (string), rating... }
        const mapped = data.shops.map((s: any) => ({
          id: s._id,
          name: s.shopName,
          type: s.shopType,
          location: s.location?.city || s.location?.address || 'India',
          phone: s.phone,
          rating: s.rating,
          isOpen: s.isOpen,
          products: s.products || [], // This might need adjustment if backend returns complex products
          owner: s.user?.name,
          ownerId: s.user?._id // Assuming user ID is available for chat
        }));
        setShops(mapped);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(mapped));
      } else throw new Error('No data');
    } catch {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try { setShops(JSON.parse(stored)); } catch { setShops(mockShops); }
      } else {
        setShops(mockShops);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!regForm.name || !regForm.type || !regForm.ownerName || !regForm.city || !regForm.state) {
      toast({ title: 'Missing Fields', description: 'Please fill all required fields (*)', variant: 'destructive' });
      return;
    }

    // Backend expects specific payload
    const payload = {
      shopName: regForm.name,
      ownerName: regForm.ownerName,
      shopType: regForm.type,
      location: {
        address: regForm.address,
        city: regForm.city,
        state: regForm.state
      },
      phone: regForm.phone,
      description: regForm.description || `Best ${regForm.type} shop in ${regForm.city}`
    };

    try {
      const token = localStorage.getItem('cropconnect_token');
      const res = await fetch(`${API_CONFIG.BASE_URL}/shop-profiles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (data.success) {
        toast({ title: 'Registered!', description: 'Your shop is now live to all farmers' });
        addNotification({ type: 'system', title: 'Shop Registered', description: `${regForm.name} is now listed` });
        fetchShops(); // Refresh list from server
      } else {
        throw new Error(data.message);
      }
    } catch (err: any) {
      toast({ title: 'Registration Failed', description: err.message || 'Check connection', variant: 'destructive' });
      // Fallback for demo if offline
      const newShop = {
        id: Date.now().toString(),
        name: regForm.name,
        type: regForm.type,
        location: `${regForm.city}, ${regForm.state}`,
        phone: regForm.phone || '',
        rating: 5.0,
        isOpen: true,
        products: regForm.products ? regForm.products.split(',').map(p => p.trim()) : ['General'],
      };
      setShops(prev => [newShop, ...prev]);
    }

    setRegisterOpen(false);
    setRegForm({
      name: '', ownerName: '', type: 'general', address: '', city: '', state: '', phone: '', products: '', description: ''
    });
  };

  const handleOrderRequest = async () => {
    if (!orderForm.items) {
      toast({ title: 'Empty List', description: 'Please list items you need', variant: 'destructive' });
      return;
    }
    setOrdering(true);
    try {
      const token = localStorage.getItem('cropconnect_token');
      // Structure items as array of strings for simple request, or backend object
      // Backend expects: items: [{ product: ID, quantity... }] OR free text note
      // Since we don't have product IDs in this simple view, we'll send a "Quotation Request"
      // using the note field primarily, or a dummy item structure if backend requires it.
      // Checking backend: It expects `items` array. We will send a generic request.

      const payload = {
        items: [{
          product: 'generic_request', // functionality to map valid product ID or handle text-only requests
          name: 'Custom Request',
          quantity: 1,
          price: 0
        }],
        totalAmount: 0,
        note: `Requested Items: ${orderForm.items}. Note: ${orderForm.note}`,
        isQuotationRequest: true
      };

      // Backend route: POST /api/shop-profiles/:shopId/orders
      // Wait! The route is POST /api/shop-profiles/:shopId/orders in shopProfiles.js
      // But we need to make sure we handle the item validation.
      // For now, let's try sending it. If backend validation fails on Product ID, 
      // we might need a "General Request" endpoint or modify backend.
      // FOR NOW: We will assume we can send a custom order. 
      // Actually, looking at backend `ShopOrder` model (inferred), it likely refs Product.
      // If so, this might fail. 
      // ALTERNATIVE: Initiate a CHAT with a "Booking Request" message.

      // Let's try the direct Chat approach for "Requests" which is safer and what user asked for ("send request... display accept/call/chat").
      // A structured "Order" might be too strict without selecting specific products.

      // We will simulate "Sending Request" by starting a chat and sending the message automatically.

      const res = await fetch(`${API_CONFIG.BASE_URL}/chat/start/${orderDialog.ownerId || orderDialog.id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const chatData = await res.json();

      if (chatData.success) {
        const chatId = chatData.chat._id;
        await fetch(`${API_CONFIG.BASE_URL}/chat/${chatId}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            content: `🛍️ New Order Request:\n${orderForm.items}\n\nNote: ${orderForm.note}`,
            messageType: 'text'
          })
        });
        toast({ title: 'Request Sent', description: 'Shop owner notified via Chat' });
      } else {
        throw new Error('Could not start chat');
      }

    } catch (err) {
      toast({ title: 'Failed', description: 'Could not send request', variant: 'destructive' });
    }
    setOrdering(false);
    setOrderDialog(null);
    setOrderForm({ items: '', note: '' });
  };

  const toggleOpen = (id: string) => {
    // Local toggle for visual feedback, usually backend controls this
    setShops(prev => prev.map(s => s.id === id ? { ...s, isOpen: !s.isOpen } : s));
  };

  const shopTypes = [...new Set(shops.map(s => s.type))];

  const filteredShops = shops.filter(shop => {
    const matchesSearch = shop.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (shop.products && shop.products.some((p: string) => p.toLowerCase().includes(searchQuery.toLowerCase())));
    const matchesType = !selectedType || shop.type === selectedType;
    return matchesSearch && matchesType;
  });

  const openWhatsApp = (shop: any) => {
    const phone = (shop.phone || '').replace(/[^0-9]/g, '');
    const message = encodeURIComponent(`Hi, I found your shop "${shop.name}" on CropConnect. I'd like to inquire about your products.`);
    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold">{t('fertilizerShops')}</h1>
        {/* Any user can register their shop */}
        <Dialog open={registerOpen} onOpenChange={setRegisterOpen}>
          <DialogTrigger asChild>
            <Button variant="farmer"><UserPlus size={18} className="mr-2" />Register Shop</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Register Your Shop</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-4 max-h-[70vh] overflow-y-auto px-1">
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Shop Name *</Label><Input placeholder="Your shop name" value={regForm.name} onChange={e => setRegForm({ ...regForm, name: e.target.value })} /></div>
                <div><Label>Owner Name *</Label><Input placeholder="Owners name" value={regForm.ownerName} onChange={e => setRegForm({ ...regForm, ownerName: e.target.value })} /></div>
              </div>
              <div><Label>Shop Type *</Label>
                <Select value={regForm.type} onValueChange={val => setRegForm({ ...regForm, type: val })}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent className="bg-background">
                    <SelectItem value="fertilizer">Fertilizer</SelectItem>
                    <SelectItem value="seeds">Seeds</SelectItem>
                    <SelectItem value="pesticides">Pesticides</SelectItem>
                    <SelectItem value="equipment">Equipment</SelectItem>
                    <SelectItem value="feed">Feed</SelectItem>
                    <SelectItem value="organic">Organic Products</SelectItem>
                    <SelectItem value="irrigation">Irrigation</SelectItem>
                    <SelectItem value="nursery">Nursery / Plants</SelectItem>
                    <SelectItem value="general">General Agriculture</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Address *</Label><Input placeholder="Shop address" value={regForm.address} onChange={e => setRegForm({ ...regForm, address: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>City *</Label><Input placeholder="City" value={regForm.city} onChange={e => setRegForm({ ...regForm, city: e.target.value })} /></div>
                <div><Label>State *</Label><Input placeholder="State" value={regForm.state} onChange={e => setRegForm({ ...regForm, state: e.target.value })} /></div>
              </div>
              <div><Label>Phone *</Label><Input placeholder="+91..." value={regForm.phone} onChange={e => setRegForm({ ...regForm, phone: e.target.value })} /></div>
              <div><Label>Description</Label><Input placeholder="Short description" value={regForm.description} onChange={e => setRegForm({ ...regForm, description: e.target.value })} /></div>
              <Button variant="farmer" className="w-full" onClick={handleRegister}>Register Shop</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
        <Input placeholder={t('search') + '...'} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-12" />
      </div>

      {/* Type Filters */}
      <div className="flex flex-wrap gap-2">
        <Button variant={selectedType === null ? 'default' : 'outline'} size="sm" onClick={() => setSelectedType(null)}>All</Button>
        {shopTypes.map(type => (
          <Button key={type} variant={selectedType === type ? 'default' : 'outline'} size="sm" onClick={() => setSelectedType(type)}>{type}</Button>
        ))}
      </div>

      {/* Shop Cards */}
      {loading ? (
        <div className="text-center py-10">Loading shops...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredShops.map(shop => (
            <Card key={shop.id} className="overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-lg">{shop.name}</h3>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin size={14} /><span>{shop.location}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{shop.type}</Badge>
                      <Badge variant={shop.isOpen ? 'default' : 'secondary'} className={shop.isOpen ? 'bg-success' : ''}>
                        <Clock size={12} className="mr-1" />{shop.isOpen ? 'Online' : 'Offline'}
                      </Badge>
                    </div>
                    <Switch checked={shop.isOpen} onCheckedChange={() => toggleOpen(shop.id)} />
                  </div>
                </div>

                <div className="flex items-center gap-1 mb-3">
                  <Star size={16} className="text-accent fill-accent" /><span className="font-medium">{shop.rating?.toFixed(1) || 'New'}</span>
                </div>

                <div className="mb-4">
                  <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                    <Package size={14} /><span>Products Available</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(Array.isArray(shop.products) ? shop.products : []).slice(0, 5).map((product: any, i: number) => (
                      <Badge key={i} variant="outline" className="text-xs">{typeof product === 'string' ? product : product.name}</Badge>
                    ))}
                    {(shop.products?.length || 0) === 0 && <span className="text-xs text-muted-foreground">Contact for details</span>}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button variant="farmer" className="flex-1" disabled={!shop.isOpen} onClick={() => setOrderDialog(shop)}>
                    <ShoppingCart size={16} className="mr-1" /> Request Items
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => {
                    navigate(`/chat?userId=${shop.ownerId || shop.id}&userName=${encodeURIComponent(shop.name)}`);
                  }}>
                    <MessageCircle size={16} />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => {
                    const phone = (shop.phone || '').replace(/[^0-9]/g, '');
                    if (phone) window.open(`tel:${phone}`, '_self');
                    else toast({ description: 'No phone number available' });
                  }}>
                    <Phone size={16} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && filteredShops.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Store size={48} className="mx-auto mb-4 opacity-50" />
          <p className="text-lg">No shops found</p>
          <p className="text-sm">Try adjusting your search or register your shop!</p>
        </div>
      )}

      {/* Request Items Dialog */}
      <Dialog open={!!orderDialog} onOpenChange={() => setOrderDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Items from {orderDialog?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Items List</Label>
              <Textarea
                placeholder="e.g. 2 bags of Urea, 1kg Tomato Seeds..."
                value={orderForm.items}
                onChange={e => setOrderForm({ ...orderForm, items: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Additional Note</Label>
              <Input
                placeholder="Any specific brand or delivery request?"
                value={orderForm.note}
                onChange={e => setOrderForm({ ...orderForm, note: e.target.value })}
              />
            </div>
            <div className="bg-yellow-50 text-yellow-800 text-xs p-2 rounded">
              This will send a message to the shop owner. They will confirm availability and price via chat.
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOrderDialog(null)}>Cancel</Button>
            <Button variant="farmer" onClick={handleOrderRequest} disabled={ordering}>
              {ordering ? 'Sending...' : 'Send Request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FertilizerShops;
