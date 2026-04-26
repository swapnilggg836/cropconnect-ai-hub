import React, { useState, useEffect } from 'react';
import { Search, Truck as TruckIcon, Phone, MapPin, Package, IndianRupee, UserPlus, Navigation, MessageCircle, ExternalLink, ArrowRight, Calendar, Info, Clock, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useNotifications } from '@/contexts/NotificationContext';
import { API_CONFIG, mockTransport } from '@/services/api';
import { cn } from '@/lib/utils';

const STORAGE_KEY = 'cropconnect_transporters';

const Transport: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addNotification } = useNotifications();
  const [searchQuery, setSearchQuery] = useState('');
  const [registerOpen, setRegisterOpen] = useState(false);
  const [transporters, setTransporters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [contactDialog, setContactDialog] = useState<any>(null);
  const [regForm, setRegForm] = useState({
    name: '',
    vehicleType: '',
    vehicleNumber: '',
    licenseNumber: '',
    capacity: '',
    capacityUnit: 'ton',
    ratePerKm: '',
    city: '',
    state: '',
    phone: ''
  });
  const [bookDialog, setBookDialog] = useState<any>(null);
  const [bookForm, setBookForm] = useState({ pickup: '', dropoff: '', date: '', loadDescription: 'General Produce' });
  const [activeTab, setActiveTab] = useState<'booking' | 'routes'>('booking');
  const [routes, setRoutes] = useState<any[]>([]);
  const [routesLoading, setRoutesLoading] = useState(false);
  const [routeFilters, setRouteFilters] = useState({ from: '', to: '', date: '' });

  useEffect(() => { fetchTransporters(); }, []);

  const fetchTransporters = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/transporters`);
      const data = await res.json();
      if (data.success && data.transporters?.length > 0) {
        setTransporters(data.transporters);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data.transporters));
      } else throw new Error('No data');
    } catch {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try { setTransporters(JSON.parse(stored)); } catch { setTransporters(mockTransport); }
      } else {
        setTransporters(mockTransport);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchRoutes = async () => {
    setRoutesLoading(true);
    try {
      const { from, to, date } = routeFilters;
      const params = new URLSearchParams();
      if (from) params.append('fromCity', from);
      if (to) params.append('toCity', to);
      if (date) params.append('date', date);

      const res = await fetch(`${API_CONFIG.BASE_URL}/transporters/routes?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setRoutes(data.routes || []);
      }
    } catch (err) {
      console.error('Failed to fetch routes', err);
    } finally {
      setRoutesLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'routes') fetchRoutes();
  }, [activeTab]);

  const handleRegister = async () => {
    const payload = {
      driverName: regForm.name,
      vehicleType: regForm.vehicleType.toLowerCase().replace(' ', '-'),
      vehicleNumber: regForm.vehicleNumber,
      licenseNumber: regForm.licenseNumber,
      loadCapacity: {
        value: Number(regForm.capacity) || 5,
        unit: regForm.capacityUnit
      },
      basePricePerKm: Number(regForm.ratePerKm) || 20,
      serviceArea: {
        city: regForm.city,
        state: regForm.state
      },
      phone: regForm.phone,
      isAvailable: true,
      isOnline: true
    };

    try {
      const token = localStorage.getItem('cropconnect_token');
      await fetch(`${API_CONFIG.BASE_URL}/transporters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
    } catch { /* local fallback */ }

    const newTransport = {
      id: Date.now().toString(),
      ...payload,
      name: payload.driverName, // for local fallback UI
      available: true,
    };

    setTransporters(prev => {
      const updated = [newTransport, ...prev];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
    setRegisterOpen(false);
    setRegForm({
      name: '', vehicleType: '', vehicleNumber: '', licenseNumber: '',
      capacity: '', capacityUnit: 'ton', ratePerKm: '', city: '', state: '', phone: ''
    });
    addNotification({ type: 'system', title: 'Transport Registered', description: `${regForm.name} is now listed` });
    toast({ title: 'Registered!', description: 'Your transport profile is now live' });
  };

  const toggleAvailability = (id: string) => {
    setTransporters(prev => {
      const updated = prev.map(t => t.id === id ? { ...t, available: !t.available } : t);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const handleBook = async () => {
    if (!bookDialog || !bookForm.pickup || !bookForm.dropoff) {
      toast({ title: 'Missing Fields', description: 'Please fill pickup and drop-off', variant: 'destructive' });
      return;
    }

    try {
      const token = localStorage.getItem('cropconnect_token');
      await fetch(`${API_CONFIG.BASE_URL}/transporters/${bookDialog.id}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(bookForm),
      });
    } catch { /* local */ }

    const name = bookDialog.name || bookDialog.driverName || 'Transporter';
    const payload = {
      pickup: { address: bookForm.pickup },
      dropoff: { address: bookForm.dropoff },
      scheduledDate: bookForm.date || new Date().toISOString(),
      loadDetails: { description: bookForm.loadDescription },
      tripType: 'general'
    };

    try {
      const token = localStorage.getItem('cropconnect_token');
      await fetch(`${API_CONFIG.BASE_URL}/transporters/${bookDialog._id || bookDialog.id}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
    } catch { /* local */ }

    // Store booking locally
    const bookings = JSON.parse(localStorage.getItem('cropconnect_bookings') || '[]');
    bookings.push({
      id: Date.now().toString(),
      transporter: name,
      ...payload,
      status: 'pending',
      createdAt: new Date().toISOString()
    });
    localStorage.setItem('cropconnect_bookings', JSON.stringify(bookings));

    addNotification({ type: 'booking', title: 'Transport Booked!', description: `${name} - ${bookForm.pickup} to ${bookForm.dropoff}` });
    toast({ title: 'Booking Confirmed!', description: `Your ride from ${bookForm.pickup} to ${bookForm.dropoff} is booked` });
    setBookDialog(null);
    setBookForm({ pickup: '', dropoff: '', date: '', loadDescription: 'General Produce' });
  };

  const openWhatsApp = (transporter: any) => {
    const phone = (transporter.phone || '').replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Hi ${transporter.name}, I need transport. Are you available? - CropConnect`);
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  const startChat = (transporter: any) => {
    navigate(`/chat?userId=${transporter.id}&userName=${encodeURIComponent(transporter.name)}&phone=${encodeURIComponent(transporter.phone || '')}`);
  };

  const filteredTransport = transporters.filter(transport => {
    const name = (transport.name || transport.driverName || '').toLowerCase();
    const type = (transport.vehicleType || '').toLowerCase();
    const query = searchQuery.toLowerCase();
    return name.includes(query) || type.includes(query);
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold">{t('transport')}</h1>
        <Dialog open={registerOpen} onOpenChange={setRegisterOpen}>
          <DialogTrigger asChild>
            <Button variant="farmer"><UserPlus size={18} className="mr-2" />Register Vehicle</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Register Your Vehicle</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-4">
              <div><Label>Your Name / Company *</Label><Input placeholder="Name" value={regForm.name} onChange={e => setRegForm({ ...regForm, name: e.target.value })} /></div>
              <div><Label>Vehicle Type *</Label>
                <Select value={regForm.vehicleType} onValueChange={val => setRegForm({ ...regForm, vehicleType: val })}>
                  <SelectTrigger><SelectValue placeholder="Select vehicle" /></SelectTrigger>
                  <SelectContent className="bg-background">
                    <SelectItem value="Truck">Truck</SelectItem>
                    <SelectItem value="Tractor Trolley">Tractor Trolley</SelectItem>
                    <SelectItem value="Mini Truck">Mini Truck</SelectItem>
                    <SelectItem value="Pickup Van">Pickup Van</SelectItem>
                    <SelectItem value="Auto/Tempo">Auto/Tempo</SelectItem>
                    <SelectItem value="Bullock Cart">Bullock Cart</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Vehicle Number *</Label><Input placeholder="MH 12 AB 1234" value={regForm.vehicleNumber} onChange={e => setRegForm({ ...regForm, vehicleNumber: e.target.value })} /></div>
                <div><Label>License Number *</Label><Input placeholder="DL-XXXXXXXXXXXXX" value={regForm.licenseNumber} onChange={e => setRegForm({ ...regForm, licenseNumber: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Capacity</Label>
                  <div className="flex gap-2">
                    <Input type="number" placeholder="5" className="flex-1" value={regForm.capacity} onChange={e => setRegForm({ ...regForm, capacity: e.target.value })} />
                    <Select value={regForm.capacityUnit} onValueChange={val => setRegForm({ ...regForm, capacityUnit: val })}>
                      <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-background">
                        <SelectItem value="ton">Ton</SelectItem>
                        <SelectItem value="kg">kg</SelectItem>
                        <SelectItem value="quintal">Qtl</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div><Label>Rate (₹/km)</Label><Input type="number" placeholder="25" value={regForm.ratePerKm} onChange={e => setRegForm({ ...regForm, ratePerKm: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>City *</Label><Input placeholder="City" value={regForm.city} onChange={e => setRegForm({ ...regForm, city: e.target.value })} /></div>
                <div><Label>State *</Label><Input placeholder="State" value={regForm.state} onChange={e => setRegForm({ ...regForm, state: e.target.value })} /></div>
              </div>
              <div><Label>Phone (with country code) *</Label><Input type="tel" placeholder="+91 XXXXX XXXXX" value={regForm.phone} onChange={e => setRegForm({ ...regForm, phone: e.target.value })} /></div>
              <Button variant="farmer" className="w-full" onClick={handleRegister}>Register Vehicle</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex bg-muted/30 p-1 rounded-xl mb-6">
        <button
          onClick={() => setActiveTab('booking')}
          className={cn(
            "flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2",
            activeTab === 'booking' ? "bg-white shadow-sm text-primary" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <TruckIcon size={16} /> Find Transport
        </button>
        <button
          onClick={() => setActiveTab('routes')}
          className={cn(
            "flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2",
            activeTab === 'routes' ? "bg-white shadow-sm text-primary" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Navigation size={16} /> Shared Routes
        </button>
      </div>

      {activeTab === 'booking' ? (
        <>
          <div className="relative mb-6">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
            <Input placeholder={t('search') + '...'} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-12 bg-white" />
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map(i => <Card key={i} className="animate-pulse"><CardContent className="p-5 h-48 bg-muted/50" /></Card>)}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTransport.map(transport => (
                <Card key={transport.id} className="overflow-hidden border-orange-100 hover:shadow-md transition-shadow">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-orange-100 dark:bg-orange-900/20 flex items-center justify-center">
                          <TruckIcon size={24} className="text-orange-600" />
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">{transport.name || transport.driverName}</h3>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <MapPin size={14} /><span>{transport.location || transport.serviceArea?.city || 'India'}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge variant={transport.available || transport.isOnline ? 'default' : 'secondary'} className={transport.available || transport.isOnline ? 'bg-green-600' : ''}>
                          {transport.available || transport.isOnline ? 'Online' : 'Offline'}
                        </Badge>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4 p-3 bg-muted/50 rounded-xl">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Vehicle Type</p>
                        <p className="font-medium capitalize">{transport.vehicleType}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Capacity</p>
                        <div className="flex items-center gap-1"><Package size={14} /><span className="font-medium">{transport.capacity || `${transport.loadCapacity?.value} ${transport.loadCapacity?.unit}`}</span></div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-1">
                        <IndianRupee size={18} className="text-primary" />
                        <span className="text-2xl font-bold text-primary">{transport.ratePerKm || transport.basePricePerKm}</span>
                        <span className="text-sm text-muted-foreground">/km</span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button variant="farmer" className="flex-1" disabled={!(transport.available || transport.isOnline)} onClick={() => setBookDialog(transport)}>
                        <Navigation size={16} className="mr-1" />Book Now
                      </Button>
                      <Button variant="outline" size="icon" onClick={() => openWhatsApp(transport)}>
                        <ExternalLink size={16} />
                      </Button>
                      <Button variant="outline" size="icon" onClick={() => startChat(transport)}>
                        <MessageCircle size={16} />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {!loading && filteredTransport.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <TruckIcon size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-lg">No transport available</p>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-4 flex flex-col md:flex-row gap-4">
              <div className="flex-1 space-y-1">
                <Label>From City</Label>
                <Input placeholder="Nashik" value={routeFilters.from} onChange={e => setRouteFilters({ ...routeFilters, from: e.target.value })} />
              </div>
              <div className="flex-1 space-y-1">
                <Label>To City</Label>
                <Input placeholder="Yeola" value={routeFilters.to} onChange={e => setRouteFilters({ ...routeFilters, to: e.target.value })} />
              </div>
              <div className="flex-none space-y-1">
                <Label>Date</Label>
                <Input type="date" className="w-[180px]" value={routeFilters.date} onChange={e => setRouteFilters({ ...routeFilters, date: e.target.value })} />
              </div>
              <div className="flex items-end">
                <Button variant="farmer" className="w-full md:w-auto" onClick={fetchRoutes}>
                  <Search size={18} className="mr-2" /> Search
                </Button>
              </div>
            </CardContent>
          </Card>

          {routesLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-24 bg-muted animate-pulse rounded-xl" />)}
            </div>
          ) : routes.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {routes.map(route => (
                <Card key={route._id} className="hover:shadow-md transition-shadow border-blue-100 overflow-hidden">
                  <div className="bg-blue-50/50 px-4 py-2 flex items-center justify-between border-b border-blue-100">
                    <div className="flex items-center gap-2 text-primary font-bold">
                      <MapPin size={16} />
                      {route.startLocation.city} <ArrowRight size={14} /> {route.endLocation.city}
                    </div>
                    <Badge variant="outline" className="bg-white text-blue-700 border-blue-200">
                      {route.vehicleType}
                    </Badge>
                  </div>
                  <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="flex flex-col">
                          <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock size={12} /> Departure</span>
                          <span className="font-semibold text-sm">{new Date(route.departureTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                        </div>
                        <div className="w-px h-8 bg-border hidden md:block" />
                        <div className="flex flex-col">
                          <span className="text-xs text-muted-foreground flex items-center gap-1"><Package size={12} /> Available Space</span>
                          <span className="font-semibold text-sm">{route.availableSpace.value} {route.availableSpace.unit}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right mr-2">
                          <p className="text-xs text-muted-foreground line-through">₹{(route.baseFare * 1.5).toFixed(0)}</p>
                          <p className="text-xl font-bold text-primary">₹{route.baseFare}</p>
                        </div>
                        <Button variant="farmer" className="gap-2" onClick={() => startChat({ id: route.transporter?.user || route.driver, name: route.transporter?.driverName || 'Transporter' })}>
                          <CheckCircle2 size={16} /> Join Path
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-muted/20 rounded-3xl border-2 border-dashed border-muted">
              <Navigation size={48} className="mx-auto mb-4 opacity-20" />
              <p className="font-medium text-muted-foreground">No shared routes found for this path.</p>
              <p className="text-sm text-muted-foreground">Try searching for other cities or check back later.</p>
            </div>
          )}
        </div>
      )}

      {/* Booking Dialog */}
      <Dialog open={!!bookDialog} onOpenChange={() => setBookDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Book Transport - {bookDialog?.name || bookDialog?.driverName}</DialogTitle></DialogHeader>
          {bookDialog && (
            <div className="space-y-4 mt-4">
              <div className="p-3 bg-muted rounded-lg text-center">
                <p className="font-medium capitalize">{bookDialog.vehicleType} • {bookDialog.capacity || `${bookDialog.loadCapacity?.value} ${bookDialog.loadCapacity?.unit}`}</p>
                <p className="text-primary font-bold">₹{bookDialog.ratePerKm || bookDialog.basePricePerKm}/km</p>
              </div>
              <div><Label>Pickup Location *</Label><Input placeholder="Enter pickup address" value={bookForm.pickup} onChange={e => setBookForm({ ...bookForm, pickup: e.target.value })} /></div>
              <div><Label>Drop-off Location *</Label><Input placeholder="Enter destination" value={bookForm.dropoff} onChange={e => setBookForm({ ...bookForm, dropoff: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Date</Label><Input type="date" value={bookForm.date} onChange={e => setBookForm({ ...bookForm, date: e.target.value })} /></div>
                <div><Label>What are you moving? *</Label><Input placeholder="e.g., 50 bags of Urea" value={bookForm.loadDescription} onChange={e => setBookForm({ ...bookForm, loadDescription: e.target.value })} /></div>
              </div>
              <Button variant="farmer" className="w-full" onClick={handleBook}>
                <Navigation size={18} className="mr-2" />Confirm Booking
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Transport;
