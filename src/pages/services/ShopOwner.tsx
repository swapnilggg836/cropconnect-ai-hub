import React, { useState, useEffect } from 'react';
import { Store, Plus, Package, MapPin, Phone, MessageSquare, ExternalLink, Trash2, UserPlus, MessageCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { API_CONFIG, mockShops } from '@/services/api';

const SHOP_STORAGE_KEY = 'cropconnect_my_shop';
const PRODUCTS_STORAGE_KEY = 'cropconnect_shop_products';
const ALL_SHOPS_KEY = 'cropconnect_all_shops';

interface ShopProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  unit: string;
  stock: number;
  description: string;
}

interface ShopInfo {
  name: string;
  address: string;
  phone: string;
  description: string;
  isOpen: boolean;
}

const PRODUCT_CATEGORIES = ['Fertilizers', 'Seeds', 'Pesticides', 'Equipment', 'Tools', 'Organic', 'Other'];

const ShopOwner: React.FC = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const navigate = useNavigate();

  const [isRegistered, setIsRegistered] = useState(false);
  const [shopInfo, setShopInfo] = useState({
    name: '', ownerName: '', type: 'general', address: '', city: '', state: '', phone: '', description: '', isOpen: true
  });
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [newProduct, setNewProduct] = useState<Omit<ShopProduct, 'id'>>({ name: '', category: 'Fertilizers', price: 0, unit: 'kg', stock: 0, description: '' });
  const [otherShops, setOtherShops] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [contactDialog, setContactDialog] = useState<any>(null);

  useEffect(() => {
    // Load my shop
    const storedShop = localStorage.getItem(SHOP_STORAGE_KEY);
    if (storedShop) {
      try {
        const parsed = JSON.parse(storedShop);
        setShopInfo(parsed);
        setIsRegistered(true);
      } catch { }
    }
    // Load my products
    const storedProducts = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (storedProducts) {
      try { setProducts(JSON.parse(storedProducts)); } catch { }
    }
    fetchShops();
  }, []);

  const fetchShops = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/shop-profiles`);
      const data = await res.json();
      if (data.success && data.shops?.length > 0) {
        setOtherShops(data.shops);
        localStorage.setItem(ALL_SHOPS_KEY, JSON.stringify(data.shops));
      } else throw new Error('No data');
    } catch {
      const stored = localStorage.getItem(ALL_SHOPS_KEY);
      if (stored) {
        try { setOtherShops(JSON.parse(stored)); } catch { setOtherShops(mockShops); }
      } else {
        setOtherShops(mockShops.map(s => ({ ...s, owner: s.name, products: (s as any).products?.length || 0, rating: s.rating, isOpen: s.isOpen, address: s.location, phone: s.phone })));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!shopInfo.name || !shopInfo.phone || !shopInfo.address || !shopInfo.ownerName || !shopInfo.city || !shopInfo.state) {
      toast({ title: 'Error', description: 'Please fill all required fields', variant: 'destructive' });
      return;
    }

    const payload = {
      shopName: shopInfo.name,
      ownerName: shopInfo.ownerName,
      shopType: shopInfo.type,
      location: {
        address: shopInfo.address,
        city: shopInfo.city,
        state: shopInfo.state
      },
      phone: shopInfo.phone,
      description: shopInfo.description
    };

    try {
      const token = localStorage.getItem('cropconnect_token');
      const res = await fetch(`${API_CONFIG.BASE_URL}/shop-profiles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.success) {
        throw new Error(data.message);
      }
    } catch (err: any) {
      toast({ title: 'Registration Failed', description: err.message || 'Network error', variant: 'destructive' });
      return;
    }

    localStorage.setItem(SHOP_STORAGE_KEY, JSON.stringify(shopInfo));
    setIsRegistered(true);
    setShowRegister(false);
    addNotification({ type: 'system', title: 'Shop Registered!', description: `${shopInfo.name} is now visible to farmers` });
    toast({ title: 'Shop Registered!', description: 'Your shop is now visible to farmers' });
  };

  const handleAddProduct = async () => {
    if (!newProduct.name || newProduct.price <= 0) {
      toast({ title: 'Error', description: 'Please fill product details', variant: 'destructive' });
      return;
    }
    const product = { ...newProduct, id: Date.now().toString() };
    const updatedProducts = [...products, product];
    setProducts(updatedProducts);
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updatedProducts));
    setNewProduct({ name: '', category: 'Fertilizers', price: 0, unit: 'kg', stock: 0, description: '' });
    setShowAddProduct(false);
    toast({ title: 'Product Added!', description: `${newProduct.name} added to your shop` });
  };

  const deleteProduct = (id: string) => {
    const updated = products.filter(p => p.id !== id);
    setProducts(updated);
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updated));
    toast({ title: 'Product Removed' });
  };

  const openWhatsApp = (shop: any) => {
    const phone = (shop.phone || '').replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Hi, I want to buy from ${shop.name} - CropConnect`);
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  const startChat = (shop: any) => {
    navigate(`/chat?userId=${shop.id}&userName=${encodeURIComponent(shop.name || shop.owner)}&phone=${encodeURIComponent(shop.phone || '')}`);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Store size={28} /> Shop Owner</h1>
          <p className="text-muted-foreground text-sm">Sell fertilizers, seeds, pesticides & equipment</p>
        </div>
        {!isRegistered && (
          <Button variant="farmer" onClick={() => setShowRegister(true)}>
            <Plus size={18} className="mr-2" /> Register Shop
          </Button>
        )}
      </div>

      {/* My Shop Section */}
      {isRegistered && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">🏪 {shopInfo.name}</CardTitle>
            <div className="flex items-center gap-2">
              <Label htmlFor="shop-open" className="text-sm">Open</Label>
              <Switch id="shop-open" checked={shopInfo.isOpen} onCheckedChange={(v) => {
                const updated = { ...shopInfo, isOpen: v };
                setShopInfo(updated);
                localStorage.setItem(SHOP_STORAGE_KEY, JSON.stringify(updated));
              }} />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><MapPin size={14} />{shopInfo.address}</span>
              <span className="flex items-center gap-1"><Phone size={14} />{shopInfo.phone}</span>
            </div>
            <Badge variant={shopInfo.isOpen ? 'default' : 'secondary'}>{shopInfo.isOpen ? '🟢 Open' : '🔴 Closed'}</Badge>

            <div className="flex items-center justify-between">
              <h3 className="font-semibold">My Products ({products.length})</h3>
              <Button size="sm" variant="farmer" onClick={() => setShowAddProduct(true)}>
                <Plus size={16} className="mr-1" /> Add Product
              </Button>
            </div>

            {products.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">No products yet. Add your first product!</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {products.map(p => (
                  <Card key={p.id} className="p-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium">{p.name}</p>
                        <Badge variant="outline" className="text-xs mt-1">{p.category}</Badge>
                        <p className="text-primary font-bold mt-1">₹{p.price}/{p.unit}</p>
                        <p className="text-xs text-muted-foreground">Stock: {p.stock}</p>
                      </div>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => deleteProduct(p.id)}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Browse Other Shops */}
      <div>
        <h2 className="text-lg font-semibold mb-3">All Shops Near You</h2>
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map(i => <Card key={i} className="animate-pulse"><CardContent className="p-4 h-24 bg-muted/50" /></Card>)}
          </div>
        ) : (
          <div className="space-y-3">
            {otherShops.map(shop => (
              <Card key={shop.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{shop.name}</h3>
                        <Badge variant={shop.isOpen ? 'default' : 'secondary'} className="text-xs">
                          {shop.isOpen ? 'Open' : 'Closed'}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{shop.owner || shop.type}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1"><MapPin size={12} />{shop.address || shop.location}</p>
                      <p className="text-xs mt-1">⭐ {shop.rating} · {typeof shop.products === 'number' ? shop.products : (shop.products?.length || 0)} products</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Button size="sm" variant="outline" onClick={() => openWhatsApp(shop)}>
                        <ExternalLink size={14} className="mr-1" /> WhatsApp
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => startChat(shop)}>
                        <MessageCircle size={14} className="mr-1" /> Chat
                      </Button>
                      {shop.phone && (
                        <Button size="sm" variant="ghost" onClick={() => window.location.href = `tel:${shop.phone}`}>
                          <Phone size={14} className="mr-1" /> Call
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Register Dialog */}
      <Dialog open={showRegister} onOpenChange={setShowRegister}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Register Your Shop</DialogTitle></DialogHeader>
          <div className="space-y-4 max-h-[70vh] overflow-y-auto px-1">
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Shop Name *</Label><Input value={shopInfo.name} onChange={e => setShopInfo(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Krishi Kendra" /></div>
              <div><Label>Owner Name *</Label><Input value={shopInfo.ownerName} onChange={e => setShopInfo(p => ({ ...p, ownerName: e.target.value }))} placeholder="Owners name" /></div>
            </div>
            <div><Label>Shop Type *</Label>
              <Select value={shopInfo.type} onValueChange={val => setShopInfo(p => ({ ...p, type: val }))}>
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
            <div><Label>Address *</Label><Input value={shopInfo.address} onChange={e => setShopInfo(p => ({ ...p, address: e.target.value }))} placeholder="Shop address" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>City *</Label><Input value={shopInfo.city} onChange={e => setShopInfo(p => ({ ...p, city: e.target.value }))} placeholder="City" /></div>
              <div><Label>State *</Label><Input value={shopInfo.state} onChange={e => setShopInfo(p => ({ ...p, state: e.target.value }))} placeholder="State" /></div>
            </div>
            <div><Label>Phone *</Label><Input value={shopInfo.phone} onChange={e => setShopInfo(p => ({ ...p, phone: e.target.value }))} placeholder="+91..." /></div>
            <div><Label>Description</Label><Textarea value={shopInfo.description} onChange={e => setShopInfo(p => ({ ...p, description: e.target.value }))} placeholder="What do you sell?" /></div>
            <Button variant="farmer" className="w-full" onClick={handleRegister}>Register Shop</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Product Dialog */}
      <Dialog open={showAddProduct} onOpenChange={setShowAddProduct}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Product</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Product Name *</Label><Input value={newProduct.name} onChange={e => setNewProduct(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Urea 50kg" /></div>
            <div><Label>Category</Label>
              <Select value={newProduct.category} onValueChange={v => setNewProduct(p => ({ ...p, category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent className="bg-background">{PRODUCT_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Price (₹) *</Label><Input type="number" value={newProduct.price || ''} onChange={e => setNewProduct(p => ({ ...p, price: Number(e.target.value) }))} /></div>
              <div><Label>Unit</Label><Input value={newProduct.unit} onChange={e => setNewProduct(p => ({ ...p, unit: e.target.value }))} placeholder="kg, bag, piece" /></div>
            </div>
            <div><Label>Stock</Label><Input type="number" value={newProduct.stock || ''} onChange={e => setNewProduct(p => ({ ...p, stock: Number(e.target.value) }))} /></div>
            <div><Label>Description</Label><Textarea value={newProduct.description} onChange={e => setNewProduct(p => ({ ...p, description: e.target.value }))} /></div>
            <Button variant="farmer" className="w-full" onClick={handleAddProduct}>Add Product</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ShopOwner;
