import React, { useState } from 'react';
import { 
  Truck, 
  MapPin, 
  Calendar, 
  Clock, 
  Package,
  ChevronRight,
  Star,
  Phone,
  CheckCircle,
  XCircle,
  Loader2,
  Navigation
} from 'lucide-react';
import { useLanguage } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

interface TransportProvider {
  _id: string;
  driverName: string;
  vehicleType: string;
  vehicleNumber: string;
  capacity: string;
  pricePerKm: number;
  location: string;
  phone: string;
  available: boolean;
  rating: number;
  reviewCount: number;
}

interface Booking {
  _id: string;
  transport: TransportProvider;
  pickup: { address: string; city: string };
  dropoff: { address: string; city: string };
  distance: number;
  cargo: string;
  scheduledDate: string;
  scheduledTime: string;
  status: 'pending' | 'accepted' | 'in-progress' | 'completed' | 'cancelled';
  estimatedPrice: number;
  createdAt: string;
}

const mockProviders: TransportProvider[] = [
  {
    _id: '1',
    driverName: 'रामलाल यादव',
    vehicleType: 'truck',
    vehicleNumber: 'MH12AB1234',
    capacity: '10 Tons',
    pricePerKm: 25,
    location: 'Pune, Maharashtra',
    phone: '+91 98765 43210',
    available: true,
    rating: 4.8,
    reviewCount: 156
  },
  {
    _id: '2',
    driverName: 'सुरेश पाटील',
    vehicleType: 'tractor',
    vehicleNumber: 'MH14CD5678',
    capacity: '3 Tons',
    pricePerKm: 15,
    location: 'Nashik, Maharashtra',
    phone: '+91 98765 43211',
    available: true,
    rating: 4.6,
    reviewCount: 89
  },
  {
    _id: '3',
    driverName: 'महेश कुमार',
    vehicleType: 'mini-truck',
    vehicleNumber: 'MH15EF9012',
    capacity: '2 Tons',
    pricePerKm: 18,
    location: 'Satara, Maharashtra',
    phone: '+91 98765 43212',
    available: false,
    rating: 4.9,
    reviewCount: 234
  }
];

const mockBookings: Booking[] = [
  {
    _id: '1',
    transport: mockProviders[0],
    pickup: { address: 'Shivaji Nagar', city: 'Pune' },
    dropoff: { address: 'APMC Market', city: 'Mumbai' },
    distance: 150,
    cargo: 'Tomatoes - 5 Tons',
    scheduledDate: '2024-01-15',
    scheduledTime: '06:00 AM',
    status: 'in-progress',
    estimatedPrice: 3750,
    createdAt: new Date().toISOString()
  },
  {
    _id: '2',
    transport: mockProviders[1],
    pickup: { address: 'Farm Area', city: 'Nashik' },
    dropoff: { address: 'Local Mandi', city: 'Nashik' },
    distance: 25,
    cargo: 'Grapes - 2 Tons',
    scheduledDate: '2024-01-10',
    scheduledTime: '08:00 AM',
    status: 'completed',
    estimatedPrice: 375,
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString()
  }
];

const VEHICLE_ICONS: Record<string, string> = {
  truck: '🚛',
  tractor: '🚜',
  'mini-truck': '🚐',
  pickup: '🛻',
  tempo: '🚚'
};

const TransportBooking: React.FC = () => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [providers, setProviders] = useState<TransportProvider[]>(mockProviders);
  const [bookings, setBookings] = useState<Booking[]>(mockBookings);
  const [selectedProvider, setSelectedProvider] = useState<TransportProvider | null>(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('find');
  
  // Booking form
  const [bookingForm, setBookingForm] = useState({
    pickupAddress: '',
    pickupCity: '',
    dropoffAddress: '',
    dropoffCity: '',
    distance: '',
    cargo: '',
    scheduledDate: '',
    scheduledTime: ''
  });

  const handleSelectProvider = (provider: TransportProvider) => {
    setSelectedProvider(provider);
    setIsBookingOpen(true);
  };

  const calculateEstimatedPrice = () => {
    if (!selectedProvider || !bookingForm.distance) return 0;
    return selectedProvider.pricePerKm * Number(bookingForm.distance);
  };

  const handleBookTransport = async () => {
    if (!selectedProvider) return;
    
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const newBooking: Booking = {
      _id: Date.now().toString(),
      transport: selectedProvider,
      pickup: { address: bookingForm.pickupAddress, city: bookingForm.pickupCity },
      dropoff: { address: bookingForm.dropoffAddress, city: bookingForm.dropoffCity },
      distance: Number(bookingForm.distance),
      cargo: bookingForm.cargo,
      scheduledDate: bookingForm.scheduledDate,
      scheduledTime: bookingForm.scheduledTime,
      status: 'pending',
      estimatedPrice: calculateEstimatedPrice(),
      createdAt: new Date().toISOString()
    };
    
    setBookings([newBooking, ...bookings]);
    setIsBookingOpen(false);
    setSelectedProvider(null);
    setBookingForm({
      pickupAddress: '',
      pickupCity: '',
      dropoffAddress: '',
      dropoffCity: '',
      distance: '',
      cargo: '',
      scheduledDate: '',
      scheduledTime: ''
    });
    setIsLoading(false);
    setActiveTab('bookings');
    
    toast({
      title: 'Booking Requested!',
      description: 'The driver will confirm your booking shortly.',
    });
  };

  const getStatusBadge = (status: Booking['status']) => {
    const styles = {
      pending: 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20',
      accepted: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
      'in-progress': 'bg-primary/10 text-primary border-primary/20',
      completed: 'bg-green-500/10 text-green-600 border-green-500/20',
      cancelled: 'bg-red-500/10 text-red-600 border-red-500/20'
    };
    return (
      <Badge variant="outline" className={styles[status]}>
        {status.replace('-', ' ').toUpperCase()}
      </Badge>
    );
  };

  return (
    <div className="max-w-7xl mx-auto pb-20">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Transport Booking</h1>
        <p className="text-muted-foreground">Book trucks and tractors for your produce</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="find">Find Transport</TabsTrigger>
          <TabsTrigger value="bookings">My Bookings</TabsTrigger>
        </TabsList>

        <TabsContent value="find">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {providers.map((provider) => (
              <Card key={provider._id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-2xl">
                        {VEHICLE_ICONS[provider.vehicleType] || '🚛'}
                      </div>
                      <div>
                        <CardTitle className="text-lg">{provider.driverName}</CardTitle>
                        <p className="text-sm text-muted-foreground capitalize">
                          {provider.vehicleType.replace('-', ' ')}
                        </p>
                      </div>
                    </div>
                    <Badge variant={provider.available ? 'default' : 'secondary'}>
                      {provider.available ? 'Available' : 'Busy'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Truck size={16} className="text-muted-foreground" />
                    <span>{provider.vehicleNumber}</span>
                    <span className="text-muted-foreground">• {provider.capacity}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin size={16} className="text-muted-foreground" />
                    <span>{provider.location}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm">
                    <Star size={16} className="text-yellow-500 fill-yellow-500" />
                    <span className="font-medium">{provider.rating}</span>
                    <span className="text-muted-foreground">({provider.reviewCount} reviews)</span>
                  </div>
                  
                  <div className="pt-3 border-t border-border flex items-center justify-between">
                    <div>
                      <span className="text-2xl font-bold text-primary">₹{provider.pricePerKm}</span>
                      <span className="text-muted-foreground">/km</span>
                    </div>
                    <Button 
                      variant="farmer"
                      disabled={!provider.available}
                      onClick={() => handleSelectProvider(provider)}
                    >
                      Book Now
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="bookings">
          <div className="space-y-4">
            {bookings.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">No bookings yet</p>
                <Button 
                  variant="farmer" 
                  className="mt-4"
                  onClick={() => setActiveTab('find')}
                >
                  Find Transport
                </Button>
              </Card>
            ) : (
              bookings.map((booking) => (
                <Card key={booking._id}>
                  <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center text-2xl">
                          {VEHICLE_ICONS[booking.transport.vehicleType] || '🚛'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold">{booking.transport.driverName}</h3>
                            {getStatusBadge(booking.status)}
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">
                            {booking.transport.vehicleNumber} • {booking.transport.vehicleType}
                          </p>
                          
                          <div className="flex items-center gap-4 text-sm">
                            <div className="flex items-center gap-1">
                              <div className="w-2 h-2 rounded-full bg-green-500" />
                              <span>{booking.pickup.city}</span>
                            </div>
                            <ChevronRight size={16} className="text-muted-foreground" />
                            <div className="flex items-center gap-1">
                              <div className="w-2 h-2 rounded-full bg-red-500" />
                              <span>{booking.dropoff.city}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex flex-col md:items-end gap-2">
                        <div className="text-2xl font-bold text-primary">
                          ₹{booking.estimatedPrice}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {booking.distance} km • {booking.cargo}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(booking.scheduledDate).toLocaleDateString()} at {booking.scheduledTime}
                        </div>
                        
                        {booking.status === 'in-progress' && (
                          <Button variant="outline" size="sm" className="mt-2">
                            <Navigation size={16} className="mr-2" />
                            Track
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Booking Dialog */}
      <Dialog open={isBookingOpen} onOpenChange={setIsBookingOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Book Transport</DialogTitle>
          </DialogHeader>
          
          {selectedProvider && (
            <div className="space-y-6">
              {/* Provider Info */}
              <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/50">
                <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center text-2xl">
                  {VEHICLE_ICONS[selectedProvider.vehicleType] || '🚛'}
                </div>
                <div>
                  <h3 className="font-semibold">{selectedProvider.driverName}</h3>
                  <p className="text-sm text-muted-foreground">
                    {selectedProvider.vehicleNumber} • {selectedProvider.capacity}
                  </p>
                  <p className="text-sm font-medium text-primary">
                    ₹{selectedProvider.pricePerKm}/km
                  </p>
                </div>
              </div>
              
              {/* Pickup */}
              <div>
                <label className="text-sm font-medium mb-2 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  Pickup Location
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="Address"
                    value={bookingForm.pickupAddress}
                    onChange={(e) => setBookingForm({ ...bookingForm, pickupAddress: e.target.value })}
                  />
                  <Input
                    placeholder="City"
                    value={bookingForm.pickupCity}
                    onChange={(e) => setBookingForm({ ...bookingForm, pickupCity: e.target.value })}
                  />
                </div>
              </div>
              
              {/* Dropoff */}
              <div>
                <label className="text-sm font-medium mb-2 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  Dropoff Location
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="Address"
                    value={bookingForm.dropoffAddress}
                    onChange={(e) => setBookingForm({ ...bookingForm, dropoffAddress: e.target.value })}
                  />
                  <Input
                    placeholder="City"
                    value={bookingForm.dropoffCity}
                    onChange={(e) => setBookingForm({ ...bookingForm, dropoffCity: e.target.value })}
                  />
                </div>
              </div>
              
              {/* Distance & Cargo */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Distance (km)</label>
                  <Input
                    type="number"
                    placeholder="Enter distance"
                    value={bookingForm.distance}
                    onChange={(e) => setBookingForm({ ...bookingForm, distance: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Cargo Details</label>
                  <Input
                    placeholder="e.g., Tomatoes - 5 Tons"
                    value={bookingForm.cargo}
                    onChange={(e) => setBookingForm({ ...bookingForm, cargo: e.target.value })}
                  />
                </div>
              </div>
              
              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Date</label>
                  <Input
                    type="date"
                    value={bookingForm.scheduledDate}
                    onChange={(e) => setBookingForm({ ...bookingForm, scheduledDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Time</label>
                  <Input
                    type="time"
                    value={bookingForm.scheduledTime}
                    onChange={(e) => setBookingForm({ ...bookingForm, scheduledTime: e.target.value })}
                  />
                </div>
              </div>
              
              {/* Estimated Price */}
              {bookingForm.distance && (
                <div className="p-4 rounded-xl bg-primary/10 border border-primary/20">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Estimated Price</span>
                    <span className="text-2xl font-bold text-primary">
                      ₹{calculateEstimatedPrice()}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {bookingForm.distance} km × ₹{selectedProvider.pricePerKm}/km
                  </p>
                </div>
              )}
              
              <Button 
                variant="farmer" 
                className="w-full"
                onClick={handleBookTransport}
                disabled={!bookingForm.pickupCity || !bookingForm.dropoffCity || !bookingForm.distance || !bookingForm.scheduledDate || isLoading}
              >
                {isLoading ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  <>
                    Confirm Booking
                    <ChevronRight size={20} />
                  </>
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TransportBooking;
