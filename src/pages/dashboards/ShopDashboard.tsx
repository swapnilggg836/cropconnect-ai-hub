import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Store, Package, ShoppingCart, Star, ArrowRight,
  CheckCircle, XCircle, Loader2, Clock, TrendingUp,
  IndianRupee, RefreshCw, AlertTriangle, MessageSquare,
  Eye, ToggleLeft, ToggleRight
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { API_CONFIG } from '@/services/api';
import { cn } from '@/lib/utils';

interface DashboardStats {
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  rating: number;
  reviewCount: number;
  lowStockCount: number;
  shopType: string;
  shopName: string;
}

interface LowStockProduct {
  _id: string;
  name: string;
  stockQuantity: number;
  sellingPrice: number;
  category: string;
}

interface RecentOrder {
  _id: string;
  farmer: { _id: string; name: string; avatar?: string | null; phone?: string };
  items: { product: string; name: string; quantity: number; price: number }[];
  totalAmount: number;
  status: string;
  createdAt: string;
}

interface ShopInfo {
  _id: string;
  shopName: string;
  shopType: string;
  isOpen: boolean;
  rating: number;
  reviewCount: number;
}

const apiGet = async (path: string) => {
  const token = localStorage.getItem('cropconnect_token');
  const res = await fetch(`${API_CONFIG.BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  return res.json();
};

const apiPut = async (path: string, body: object = {}) => {
  const token = localStorage.getItem('cropconnect_token');
  const res = await fetch(`${API_CONFIG.BASE_URL}${path}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  return res.json();
};

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/10 text-yellow-600 border-yellow-200',
  confirmed: 'bg-blue-500/10 text-blue-600 border-blue-200',
  preparing: 'bg-indigo-500/10 text-indigo-600 border-indigo-200',
  shipped: 'bg-purple-500/10 text-purple-600 border-purple-200',
  delivered: 'bg-green-500/10 text-green-600 border-green-200',
  cancelled: 'bg-red-500/10 text-red-600 border-red-200',
};

const ShopDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [shopInfo, setShopInfo] = useState<ShopInfo | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [pendingOrders, setPendingOrders] = useState<RecentOrder[]>([]);
  const [lowStock, setLowStock] = useState<LowStockProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [togglingOnline, setTogglingOnline] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet('/shop-profiles/me/dashboard');
      if (res.success) {
        setStats(res.stats || null);
        setShopInfo(res.shop || null);
        setRecentOrders(res.recentOrders || []);
        setPendingOrders(res.pendingOrders || []);
        setLowStock(res.lowStockProducts || []);
      }
    } catch (err) {
      console.error('Failed to load shop dashboard', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const updateOrderStatus = async (orderId: string, status: string) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await apiPut(`/shop-profiles/orders/${orderId}/status`, { status });
      if (res.success) {
        setPendingOrders(prev => prev.filter(o => o._id !== orderId));
        setRecentOrders(prev => prev.map(o => o._id === orderId ? { ...o, status } : o));
        setStats(prev => prev ? { ...prev, pendingOrders: Math.max(0, prev.pendingOrders - 1) } : prev);
      }
    } catch (err) {
      console.error('Failed to update order', err);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const toggleOnline = async () => {
    if (!shopInfo) return;
    setTogglingOnline(true);
    try {
      const res = await apiPut('/shop-profiles/me/status', { isOpen: !shopInfo.isOpen });
      if (res.success) {
        setShopInfo(prev => prev ? { ...prev, isOpen: !prev.isOpen } : prev);
      }
    } catch (err) {
      console.error('Failed to toggle shop status', err);
    } finally {
      setTogglingOnline(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  // ─── Loading ──────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <Loader2 size={40} className="animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // ─── No Shop Profile ──────────────────────────────────────────
  if (!shopInfo && !stats) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-3xl p-6 text-white">
          <h1 className="text-2xl md:text-3xl font-bold mb-1">
            Welcome, {user?.name?.split(' ')[0]} 🏪
          </h1>
          <p className="opacity-90">Set up your shop to start selling</p>
        </div>

        <Card className="border-dashed border-2 border-primary/30">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <Store size={32} className="text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold mb-2">Set Up Your Shop</h2>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                Create your shop profile, add products, and start receiving orders from farmers in your area.
              </p>
            </div>
            <Button variant="default" size="lg" asChild>
              <Link to="/services/shop-owner">
                <Store size={18} className="mr-2" />
                Go to Shop Setup
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ─── Full Dashboard ────────────────────────────────────────────
  return (
    <div className="space-y-6 animate-fade-in">

      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-3xl p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-1">
              {shopInfo?.shopName || `${user?.name?.split(' ')[0]}'s Shop`} 🏪
            </h1>
            <p className="opacity-90">
              {stats?.pendingOrders
                ? `${stats.pendingOrders} pending order${stats.pendingOrders > 1 ? 's' : ''} to process`
                : 'All orders processed! 🎉'}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadDashboard}
            className="border-white/30 text-white hover:bg-white/10"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </Button>
        </div>

        {shopInfo && (
          <div className="mt-4 flex items-center justify-between bg-white/10 rounded-2xl px-4 py-3">
            <div className="flex items-center gap-2">
              <div className={cn('w-2.5 h-2.5 rounded-full', shopInfo.isOpen ? 'bg-green-400 animate-pulse' : 'bg-red-400')} />
              <span className="font-medium text-sm capitalize">
                {shopInfo.shopType} Shop • {shopInfo.isOpen ? 'Online' : 'Offline'}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <Star size={14} className="fill-yellow-300 text-yellow-300" />
                <span className="text-sm font-medium">{shopInfo.rating?.toFixed(1) || '—'}</span>
                {shopInfo.reviewCount > 0 && (
                  <span className="text-xs opacity-80">({shopInfo.reviewCount})</span>
                )}
              </div>
              <button
                onClick={toggleOnline}
                disabled={togglingOnline}
                className="transition-transform active:scale-95 ml-2"
                title="Toggle online status"
              >
                {togglingOnline
                  ? <Loader2 size={24} className="animate-spin text-white/80" />
                  : shopInfo.isOpen
                    ? <ToggleRight size={32} className="text-green-300" />
                    : <ToggleLeft size={32} className="text-white/60" />
                }
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Package className="w-8 h-8 mx-auto text-primary mb-2" />
            <p className="text-2xl font-bold">{stats?.totalProducts ?? 0}</p>
            <p className="text-sm text-muted-foreground">Products</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <ShoppingCart className="w-8 h-8 mx-auto text-blue-500 mb-2" />
            <p className="text-2xl font-bold">{stats?.totalOrders ?? 0}</p>
            <p className="text-sm text-muted-foreground">Orders</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <IndianRupee className="w-8 h-8 mx-auto text-green-500 mb-2" />
            <p className="text-2xl font-bold">₹{(stats?.totalRevenue ?? 0).toLocaleString('en-IN')}</p>
            <p className="text-sm text-muted-foreground">Revenue</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Star className="w-8 h-8 mx-auto text-yellow-500 mb-2" />
            <p className="text-2xl font-bold">{stats?.rating ? stats.rating.toFixed(1) : '—'}</p>
            <p className="text-sm text-muted-foreground">
              Rating {stats?.reviewCount ? `(${stats.reviewCount})` : ''}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts row */}
      {((stats?.pendingOrders ?? 0) > 0 || (stats?.lowStockCount ?? 0) > 0) && (
        <div className="flex gap-2 flex-wrap">
          {(stats?.pendingOrders ?? 0) > 0 && (
            <Badge className="bg-orange-500/10 text-orange-600 border-orange-200 text-sm px-3 py-1">
              <Clock size={13} className="mr-1" />
              {stats!.pendingOrders} Pending Order{stats!.pendingOrders > 1 ? 's' : ''}
            </Badge>
          )}
          {(stats?.lowStockCount ?? 0) > 0 && (
            <Badge className="bg-red-500/10 text-red-600 border-red-200 text-sm px-3 py-1">
              <AlertTriangle size={13} className="mr-1" />
              {stats!.lowStockCount} Low Stock Item{stats!.lowStockCount > 1 ? 's' : ''}
            </Badge>
          )}
        </div>
      )}

      {/* Pending Orders */}
      {pendingOrders.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart size={20} />
              Pending Orders
              <Badge className="bg-primary text-primary-foreground">{pendingOrders.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingOrders.map(order => (
              <div key={order._id} className="p-4 bg-muted/50 rounded-xl space-y-2 border border-border/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{order.farmer?.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {order.items?.length || 0} item{(order.items?.length || 0) > 1 ? 's' : ''} • ₹{order.totalAmount?.toLocaleString('en-IN') || 0}
                    </p>
                    <div className="flex gap-1 mt-1 flex-wrap">
                      {order.items?.slice(0, 2).map((item, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">{item.name} ×{item.quantity}</Badge>
                      ))}
                      {(order.items?.length || 0) > 2 && (
                        <Badge variant="secondary" className="text-xs">+{order.items.length - 2} more</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{formatDate(order.createdAt)}</p>
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={updatingOrderId === order._id}
                    onClick={() => updateOrderStatus(order._id, 'cancelled')}
                    className="text-red-500 hover:bg-red-50 hover:border-red-300"
                  >
                    {updatingOrderId === order._id ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    disabled={updatingOrderId === order._id}
                    onClick={() => updateOrderStatus(order._id, 'confirmed')}
                  >
                    {updatingOrderId === order._id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                    <span className="ml-1">Confirm</span>
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Low Stock Alerts */}
      {lowStock.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle size={20} />
              Low Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {lowStock.map(product => (
              <div key={product._id} className="flex items-center justify-between p-3 bg-red-500/5 rounded-xl border border-red-200/50">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{product.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{product.category}</p>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <p className="font-semibold text-sm text-red-600">
                    {product.stockQuantity} left
                  </p>
                  <p className="text-xs text-muted-foreground">₹{product.sellingPrice}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recent Orders */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp size={20} />
            Recent Orders
          </CardTitle>
          <Link to="/services/shop-owner" className="text-primary text-sm font-medium flex items-center gap-1">
            View All <ArrowRight size={16} />
          </Link>
        </CardHeader>
        <CardContent className="space-y-2">
          {recentOrders.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <ShoppingCart size={36} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No orders yet</p>
            </div>
          ) : (
            recentOrders.map(order => (
              <div key={order._id} className="flex items-center justify-between p-3 bg-muted/40 rounded-xl">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{order.farmer?.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {order.items?.length || 0} items • {formatDate(order.createdAt)}
                  </p>
                </div>
                <div className="text-right shrink-0 ml-2 flex items-center gap-2">
                  <Badge className={cn('text-xs capitalize', STATUS_COLORS[order.status] || '')}>
                    {order.status}
                  </Badge>
                  <p className="font-semibold text-sm">₹{order.totalAmount?.toLocaleString('en-IN') || 0}</p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4">
        <Button variant="outline" size="lg" asChild className="h-auto py-4">
          <Link to="/services/shop-owner" className="flex flex-col items-center gap-2">
            <Package size={24} />
            <span className="text-sm">Manage Products</span>
          </Link>
        </Button>
        <Button variant="outline" size="lg" asChild className="h-auto py-4">
          <Link to="/chat" className="flex flex-col items-center gap-2">
            <MessageSquare size={24} />
            <span className="text-sm">Messages</span>
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default ShopDashboard;
