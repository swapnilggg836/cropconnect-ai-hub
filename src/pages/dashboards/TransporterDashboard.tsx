import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Truck, MapPin, Star, ArrowRight,
  CheckCircle, XCircle, Loader2, Clock,
  IndianRupee, RefreshCw, MessageSquare,
  ToggleLeft, ToggleRight, Navigation, Package,
  Calendar, Phone, Route, Plus, Trash2, Map
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { API_CONFIG } from '@/services/api';
import { cn } from '@/lib/utils';

interface DashboardStats {
  totalTrips: number;
  completedTrips: number;
  activeTrips: number;
  pendingRequests: number;
  todayTrips: number;
  totalEarnings: number;
  totalDistance: number;
  avgRating: number;
  reviewCount: number;
  isOnline: boolean;
  isAvailable: boolean;
}

interface TripInfo {
  _id: string;
  farmer: { _id: string; name: string; avatar?: string | null; phone?: string };
  pickup: { address?: string; city?: string; state?: string };
  dropoff: { address?: string; city?: string; state?: string };
  loadDetails?: { type?: string; weight?: number; description?: string };
  fare: number;
  distance?: number;
  scheduledDate?: string;
  scheduledTime?: string;
  status: string;
  createdAt: string;
}

interface RouteInfo {
  _id: string;
  startLocation: { city: string; state: string };
  endLocation: { city: string; state: string };
  departureTime: string;
  availableSpace: { value: number; unit: string };
  status: string;
}

interface TransporterInfo {
  _id: string;
  driverName: string;
  vehicleType: string;
  vehicleNumber: string;
  isOnline: boolean;
  isAvailable: boolean;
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

const apiDelete = async (path: string) => {
  const token = localStorage.getItem('cropconnect_token');
  const res = await fetch(`${API_CONFIG.BASE_URL}${path}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  return res.json();
};

const apiPost = async (path: string, body: object = {}) => {
  const token = localStorage.getItem('cropconnect_token');
  const res = await fetch(`${API_CONFIG.BASE_URL}${path}`, {
    method: 'POST',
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
  accepted: 'bg-blue-500/10 text-blue-600 border-blue-200',
  'picked-up': 'bg-indigo-500/10 text-indigo-600 border-indigo-200',
  'in-transit': 'bg-purple-500/10 text-purple-600 border-purple-200',
  completed: 'bg-green-500/10 text-green-600 border-green-200',
  cancelled: 'bg-red-500/10 text-red-600 border-red-200',
};

const VEHICLE_LABELS: Record<string, string> = {
  pickup: '🛻 Pickup',
  'mini-truck': '🚚 Mini Truck',
  'truck-small': '🚛 Small Truck',
  'truck-medium': '🚛 Medium Truck',
  'truck-heavy': '🚛 Heavy Truck',
  'tractor-trolley': '🚜 Tractor Trolley',
  tempo: '📦 Tempo',
  container: '📦 Container',
  tanker: '⛽ Tanker',
};

const TransporterDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [profile, setProfile] = useState<TransporterInfo | null>(null);
  const [pendingTrips, setPendingTrips] = useState<TripInfo[]>([]);
  const [activeTrips, setActiveTrips] = useState<TripInfo[]>([]);
  const [recentTrips, setRecentTrips] = useState<TripInfo[]>([]);
  const [myRoutes, setMyRoutes] = useState<RouteInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingTripId, setUpdatingTripId] = useState<string | null>(null);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [showRouteForm, setShowRouteForm] = useState(false);
  const [newRoute, setNewRoute] = useState({
    startCity: '',
    startState: '',
    endCity: '',
    endState: '',
    departureTime: '',
    availableSpace: 1,
    spaceUnit: 'ton',
    baseFare: 0,
    notes: ''
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, routesRes] = await Promise.all([
        apiGet('/transporters/me/dashboard'),
        apiGet('/transporters/routes/me')
      ]);

      if (dashRes.success) {
        setStats(dashRes.stats || null);
        setProfile(dashRes.profile || null);
        setPendingTrips(dashRes.pendingTrips || []);
        setActiveTrips(dashRes.activeTrips || []);
        setRecentTrips(dashRes.recentTrips || []);
      }

      if (routesRes.success) {
        setMyRoutes(routesRes.routes || []);
      }
    } catch (err) {
      console.error('Failed to load transporter dashboard', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const handlePostRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiPost('/transporters/routes', {
        startLocation: { city: newRoute.startCity, state: newRoute.startState },
        endLocation: { city: newRoute.endCity, state: newRoute.endState },
        departureTime: newRoute.departureTime,
        availableSpace: { value: newRoute.availableSpace, unit: newRoute.spaceUnit },
        baseFare: newRoute.baseFare,
        notes: newRoute.notes
      });
      if (res.success) {
        setMyRoutes(prev => [res.route, ...prev]);
        setShowRouteForm(false);
        setNewRoute({
          startCity: '', startState: '', endCity: '', endState: '',
          departureTime: '', availableSpace: 1, spaceUnit: 'ton', baseFare: 0, notes: ''
        });
      }
    } catch (err) {
      console.error('Failed to post route', err);
    }
  };

  const deleteRoute = async (routeId: string) => {
    try {
      const res = await apiDelete(`/transporters/routes/${routeId}`);
      if (res.success) {
        setMyRoutes(prev => prev.filter(r => r._id !== routeId));
      }
    } catch (err) {
      console.error('Failed to delete route', err);
    }
  };

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const toggleOnline = async () => {
    if (!profile) return;
    setTogglingOnline(true);
    try {
      const res = await apiPut('/transporters/me/online', { isOnline: !profile.isOnline });
      if (res.success) {
        setProfile(prev => prev ? { ...prev, isOnline: !prev.isOnline } : prev);
        setStats(prev => prev ? { ...prev, isOnline: !prev.isOnline } : prev);
      }
    } catch (err) {
      console.error('Failed to toggle online status', err);
    } finally {
      setTogglingOnline(false);
    }
  };

  const updateTripStatus = async (tripId: string, status: string) => {
    setUpdatingTripId(tripId);
    try {
      const res = await apiPut(`/transporters/trips/${tripId}/status`, { status });
      if (res.success) {
        if (status === 'accepted') {
          setPendingTrips(prev => prev.filter(t => t._id !== tripId));
          setStats(prev => prev ? {
            ...prev,
            pendingRequests: Math.max(0, prev.pendingRequests - 1),
            activeTrips: prev.activeTrips + 1
          } : prev);
        } else if (status === 'rejected' || status === 'cancelled') {
          setPendingTrips(prev => prev.filter(t => t._id !== tripId));
          setActiveTrips(prev => prev.filter(t => t._id !== tripId));
          setStats(prev => prev ? { ...prev, pendingRequests: Math.max(0, prev.pendingRequests - 1) } : prev);
        }
        // Reload for completed trips
        if (status === 'completed') loadDashboard();
      }
    } catch (err) {
      console.error('Failed to update trip', err);
    } finally {
      setUpdatingTripId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  const startChat = (farmerId: string, farmerName: string) => {
    navigate(`/chat?userId=${farmerId}&userName=${encodeURIComponent(farmerName)}`);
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

  // ─── No Profile ───────────────────────────────────────────────
  if (!profile && !stats) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-500 rounded-3xl p-6 text-white">
          <h1 className="text-2xl md:text-3xl font-bold mb-1">
            Welcome, {user?.name?.split(' ')[0]} 🚛
          </h1>
          <p className="opacity-90">Register as a transporter to start receiving trip requests</p>
        </div>

        <Card className="border-dashed border-2 border-primary/30">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <Truck size={32} className="text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold mb-2">Register as Transporter</h2>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                Add your vehicle details, set your rates, and start earning by transporting goods.
              </p>
            </div>
            <Button variant="default" size="lg" asChild>
              <Link to="/services/transport">
                <Truck size={18} className="mr-2" />
                Go to Registration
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
      <div className="bg-gradient-to-r from-blue-600 to-indigo-500 rounded-3xl p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold mb-1">
              Welcome, {user?.name?.split(' ')[0]} 🚛
            </h1>
            <p className="opacity-90">
              {stats?.pendingRequests
                ? `${stats.pendingRequests} trip request${stats.pendingRequests > 1 ? 's' : ''} waiting`
                : stats?.activeTrips
                  ? `${stats.activeTrips} active trip${stats.activeTrips > 1 ? 's' : ''}`
                  : 'No pending requests right now'}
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

        {/* Online Toggle */}
        <div className="mt-4 flex items-center justify-between bg-white/10 rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2">
            <div className={cn('w-2.5 h-2.5 rounded-full', profile?.isOnline ? 'bg-green-400 animate-pulse' : 'bg-red-400')} />
            <span className="font-medium text-sm">
              {profile?.isOnline ? 'Online' : 'Offline'} • {VEHICLE_LABELS[profile?.vehicleType || ''] || profile?.vehicleType} • {profile?.vehicleNumber}
            </span>
          </div>
          <button
            onClick={toggleOnline}
            disabled={togglingOnline}
            className="transition-transform active:scale-95"
            title="Toggle online status"
          >
            {togglingOnline
              ? <Loader2 size={28} className="animate-spin text-white/80" />
              : profile?.isOnline
                ? <ToggleRight size={32} className="text-green-300" />
                : <ToggleLeft size={32} className="text-white/60" />
            }
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Route className="w-8 h-8 mx-auto text-primary mb-2" />
            <p className="text-2xl font-bold">{stats?.totalTrips ?? 0}</p>
            <p className="text-sm text-muted-foreground">Total Trips</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <CheckCircle className="w-8 h-8 mx-auto text-green-500 mb-2" />
            <p className="text-2xl font-bold">{stats?.completedTrips ?? 0}</p>
            <p className="text-sm text-muted-foreground">Completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <IndianRupee className="w-8 h-8 mx-auto text-blue-500 mb-2" />
            <p className="text-2xl font-bold">₹{(stats?.totalEarnings ?? 0).toLocaleString('en-IN')}</p>
            <p className="text-sm text-muted-foreground">Earnings</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <Star className="w-8 h-8 mx-auto text-yellow-500 mb-2" />
            <p className="text-2xl font-bold">{stats?.avgRating ? stats.avgRating.toFixed(1) : '—'}</p>
            <p className="text-sm text-muted-foreground">
              Rating {stats?.reviewCount ? `(${stats.reviewCount})` : ''}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Active/Pending badges */}
      {((stats?.activeTrips ?? 0) > 0 || (stats?.todayTrips ?? 0) > 0) && (
        <div className="flex gap-2 flex-wrap">
          {(stats?.activeTrips ?? 0) > 0 && (
            <Badge className="bg-blue-500/10 text-blue-600 border-blue-200 text-sm px-3 py-1">
              <Navigation size={13} className="mr-1" />
              {stats!.activeTrips} Active Trip{stats!.activeTrips > 1 ? 's' : ''}
            </Badge>
          )}
          {(stats?.todayTrips ?? 0) > 0 && (
            <Badge className="bg-green-500/10 text-green-600 border-green-200 text-sm px-3 py-1">
              <Calendar size={13} className="mr-1" />
              {stats!.todayTrips} Today
            </Badge>
          )}
        </div>
      )}

      {/* Active Trips */}
      {activeTrips.length > 0 && (
        <Card className="border-blue-200 bg-blue-50/30">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-blue-700">
              <Navigation size={20} />
              Active Trips
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeTrips.map(trip => (
              <div key={trip._id} className="p-4 bg-white rounded-xl space-y-2 border border-blue-200/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{trip.farmer?.name}</p>
                    <div className="text-sm text-muted-foreground space-y-0.5 mt-1">
                      <p className="flex items-center gap-1">
                        <MapPin size={12} className="text-green-500 shrink-0" />
                        <span className="truncate">{trip.pickup?.city}, {trip.pickup?.state}</span>
                      </p>
                      <p className="flex items-center gap-1">
                        <MapPin size={12} className="text-red-500 shrink-0" />
                        <span className="truncate">{trip.dropoff?.city}, {trip.dropoff?.state}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge className={cn('text-xs capitalize', STATUS_COLORS[trip.status] || '')}>
                        {trip.status.replace('-', ' ')}
                      </Badge>
                      <span className="text-sm font-semibold text-primary">₹{trip.fare}</span>
                      {trip.distance && <span className="text-xs text-muted-foreground">{trip.distance} km</span>}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  {trip.farmer?._id && (
                    <Button variant="ghost" size="sm" onClick={() => startChat(trip.farmer._id, trip.farmer.name)}>
                      <MessageSquare size={14} className="mr-1" /> Chat
                    </Button>
                  )}
                  {trip.farmer?.phone && (
                    <Button variant="ghost" size="sm" asChild>
                      <a href={`tel:${trip.farmer.phone}`}>
                        <Phone size={14} className="mr-1" /> Call
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Trip Requests */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="flex items-center gap-2">
            <Package size={20} />
            Trip Requests
            {pendingTrips.length > 0 && (
              <Badge className="bg-primary text-primary-foreground">{pendingTrips.length}</Badge>
            )}
          </CardTitle>
          <Link to="/services/transport" className="text-primary text-sm font-medium flex items-center gap-1">
            All Trips <ArrowRight size={16} />
          </Link>
        </CardHeader>
        <CardContent className="space-y-3">
          {pendingTrips.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Truck size={36} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No pending trip requests</p>
            </div>
          ) : (
            pendingTrips.map(trip => (
              <div key={trip._id} className="p-4 bg-muted/50 rounded-xl space-y-2 border border-border/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{trip.farmer?.name}</p>
                    <div className="text-sm text-muted-foreground space-y-0.5 mt-1">
                      <p className="flex items-center gap-1">
                        <MapPin size={12} className="text-green-500 shrink-0" />
                        <span className="truncate">{trip.pickup?.city || trip.pickup?.address}</span>
                      </p>
                      <p className="flex items-center gap-1">
                        <MapPin size={12} className="text-red-500 shrink-0" />
                        <span className="truncate">{trip.dropoff?.city || trip.dropoff?.address}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-sm font-semibold text-primary">₹{trip.fare}</span>
                      {trip.distance && <span className="text-xs text-muted-foreground">{trip.distance} km</span>}
                      {trip.loadDetails?.type && (
                        <Badge variant="secondary" className="text-xs capitalize">{trip.loadDetails.type}</Badge>
                      )}
                      {trip.scheduledDate && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar size={11} />
                          {formatDate(trip.scheduledDate)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  {trip.farmer?._id && (
                    <Button variant="ghost" size="sm" onClick={() => startChat(trip.farmer._id, trip.farmer.name)}>
                      <MessageSquare size={14} className="mr-1" /> Chat
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={updatingTripId === trip._id}
                    onClick={() => updateTripStatus(trip._id, 'rejected')}
                    className="text-red-500 hover:bg-red-50 hover:border-red-300"
                  >
                    {updatingTripId === trip._id ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    disabled={updatingTripId === trip._id}
                    onClick={() => updateTripStatus(trip._id, 'accepted')}
                  >
                    {updatingTripId === trip._id ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                    <span className="ml-1">Accept</span>
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Shared Routes Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="flex items-center gap-2">
            <Route size={20} />
            My Shared Routes
          </CardTitle>
          <Button size="sm" onClick={() => setShowRouteForm(!showRouteForm)} variant={showRouteForm ? "outline" : "default"}>
            {showRouteForm ? 'Cancel' : <><Plus size={16} className="mr-1" /> Post Route</>}
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {showRouteForm && (
            <form onSubmit={handlePostRoute} className="p-4 bg-muted/30 rounded-xl space-y-4 border border-primary/20 animate-in slide-in-from-top-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold px-1">Start City</label>
                  <input
                    required
                    className="w-full bg-white border rounded-lg px-3 py-2 text-sm"
                    placeholder="e.g. Nashik"
                    value={newRoute.startCity}
                    onChange={e => setNewRoute({ ...newRoute, startCity: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold px-1">Start State</label>
                  <input
                    required
                    className="w-full bg-white border rounded-lg px-3 py-2 text-sm"
                    placeholder="e.g. MH"
                    value={newRoute.startState}
                    onChange={e => setNewRoute({ ...newRoute, startState: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold px-1">End City</label>
                  <input
                    required
                    className="w-full bg-white border rounded-lg px-3 py-2 text-sm"
                    placeholder="e.g. Yeola"
                    value={newRoute.endCity}
                    onChange={e => setNewRoute({ ...newRoute, endCity: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold px-1">End State</label>
                  <input
                    required
                    className="w-full bg-white border rounded-lg px-3 py-2 text-sm"
                    placeholder="e.g. MH"
                    value={newRoute.endState}
                    onChange={e => setNewRoute({ ...newRoute, endState: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold px-1">Departure Time</label>
                  <input
                    required
                    type="datetime-local"
                    className="w-full bg-white border rounded-lg px-3 py-2 text-sm"
                    value={newRoute.departureTime}
                    onChange={e => setNewRoute({ ...newRoute, departureTime: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold px-1">Base Fare (₹)</label>
                  <input
                    required
                    type="number"
                    className="w-full bg-white border rounded-lg px-3 py-2 text-sm"
                    placeholder="500"
                    value={newRoute.baseFare}
                    onChange={e => setNewRoute({ ...newRoute, baseFare: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold px-1">Available Space</label>
                  <input
                    required
                    type="number"
                    className="w-full bg-white border rounded-lg px-3 py-2 text-sm"
                    value={newRoute.availableSpace}
                    onChange={e => setNewRoute({ ...newRoute, availableSpace: parseInt(e.target.value) || 0 })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold px-1">Unit</label>
                  <select
                    className="w-full bg-white border rounded-lg px-3 py-2 text-sm"
                    value={newRoute.spaceUnit}
                    onChange={e => setNewRoute({ ...newRoute, spaceUnit: e.target.value })}
                  >
                    <option value="ton">Ton</option>
                    <option value="kg">Kg</option>
                    <option value="quintal">Quintal</option>
                  </select>
                </div>
              </div>
              <Button type="submit" className="w-full">Create Shared Route</Button>
            </form>
          )}

          {myRoutes.length === 0 && !showRouteForm ? (
            <div className="text-center py-6 text-muted-foreground bg-muted/20 rounded-xl">
              <Map size={32} className="mx-auto mb-2 opacity-20" />
              <p className="text-sm">No active shared routes.</p>
              <p className="text-xs">Post a route to find cargo on your path.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {myRoutes.map(route => (
                <div key={route._id} className="p-4 bg-muted/40 rounded-xl border border-border/50 group">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold">{route.startLocation.city}</span>
                        <ArrowRight size={14} className="text-muted-foreground" />
                        <span className="font-bold">{route.endLocation.city}</span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar size={12} /> {formatDate(route.departureTime)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Package size={12} /> {route.availableSpace.value} {route.availableSpace.unit} free
                        </span>
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                          route.status === 'active' ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                        )}>
                          {route.status}
                        </span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => deleteRoute(route._id)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Completed Trips */}
      {recentTrips.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <Clock size={20} />
              Trip History
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentTrips.map(trip => (
              <div key={trip._id} className="flex items-center justify-between p-3 bg-muted/40 rounded-xl">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{trip.farmer?.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {trip.pickup?.city} → {trip.dropoff?.city} • {formatDate(trip.createdAt)}
                  </p>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <p className="font-semibold text-sm text-green-600">₹{trip.fare}</p>
                  {trip.distance && <p className="text-xs text-muted-foreground">{trip.distance} km</p>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-4">
        <Button variant="outline" size="lg" asChild className="h-auto py-4">
          <Link to="/services/transport" className="flex flex-col items-center gap-2">
            <Truck size={24} />
            <span className="text-sm">My Profile</span>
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

export default TransporterDashboard;
