import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Cloud,
  TrendingUp,
  Users,
  ShoppingBag,
  Stethoscope,
  Bug,
  Truck,
  MessageSquare,
  ArrowRight,
  Sun,
  Droplets,
  Wind,
  Plus,
  BarChart3,
  Loader2,
  Star,
  MapPin,
  IndianRupee,
} from 'lucide-react';
import { useLanguage } from '@/i18n';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { mockWeather, mockMarketPrices, API_CONFIG } from '@/services/api';

// Import role-specific dashboards
import LaborDashboard from './dashboards/LaborDashboard';
import DoctorDashboard from './dashboards/DoctorDashboard';
import ShopDashboard from './dashboards/ShopDashboard';
import TransporterDashboard from './dashboards/TransporterDashboard';

const quickActions = [
  { path: '/services/price', icon: TrendingUp, labelKey: 'aiPricePrediction' as const, color: 'bg-success' },
  { path: '/services/labor', icon: Users, labelKey: 'laborFinder' as const, color: 'bg-secondary' },
  { path: '/services/doctor', icon: Stethoscope, labelKey: 'doctorConsultation' as const, color: 'bg-info' },
  { path: '/services/disease', icon: Bug, labelKey: 'diseaseDetection' as const, color: 'bg-destructive' },
  { path: '/services/transport', icon: Truck, labelKey: 'transport' as const, color: 'bg-warning' },
  { path: '/ai-advisor', icon: MessageSquare, labelKey: 'aiChatbot' as const, color: 'bg-primary' },
];

// Weather condition to icon mapping
function getWeatherIcon(condition: string) {
  const c = (condition || '').toLowerCase();
  if (c.includes('rain') || c.includes('drizzle') || c.includes('shower')) return '🌧️';
  if (c.includes('thunder') || c.includes('storm')) return '⛈️';
  if (c.includes('snow')) return '❄️';
  if (c.includes('fog') || c.includes('mist') || c.includes('haze')) return '🌫️';
  if (c.includes('cloud') || c.includes('overcast')) return '⛅';
  if (c.includes('clear') || c.includes('sunny')) return '☀️';
  return '🌤️';
}

// ─── Available Laborers Section ────────────────────────────────────────────
interface LaborPreview {
  _id: string;
  user: { _id: string; name: string; avatar?: string };
  name: string;
  skills: string[];
  location: { city: string; state: string };
  wageAmount: number;
  wageType: string;
  rating: number;
  reviewCount: number;
  isOpenToWork: boolean;
}

const AvailableLaborersSection: React.FC = () => {
  const [laborers, setLaborers] = useState<LaborPreview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLaborers = async () => {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'}/labor-profiles?limit=3`
        );
        const data = await res.json();
        if (data.success && data.laborers) {
          setLaborers(data.laborers.slice(0, 3));
        }
      } catch {
        // silently fail — section just stays hidden
      } finally {
        setLoading(false);
      }
    };
    fetchLaborers();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground py-2">
        <Loader2 size={16} className="animate-spin" />
        <span className="text-sm">Loading available workers...</span>
      </div>
    );
  }

  if (laborers.length === 0) return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <Users size={20} className="text-secondary" />
          Available Laborers
        </h2>
        <Link to="/services/labor" className="text-primary text-sm font-medium flex items-center gap-1">
          View All <ArrowRight size={16} />
        </Link>
      </div>
      <div className="space-y-3">
        {laborers.map(laborer => (
          <div
            key={laborer._id}
            className="flex items-center justify-between p-4 bg-card border border-border rounded-xl hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-11 h-11 rounded-full bg-secondary/20 flex items-center justify-center shrink-0">
                <span className="text-lg font-bold text-secondary">
                  {(laborer.name || laborer.user?.name || '?')[0].toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{laborer.name || laborer.user?.name}</p>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPin size={10} />
                  {laborer.location?.city}, {laborer.location?.state}
                </p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  {laborer.skills?.slice(0, 2).map(s => (
                    <span key={s} className="text-xs bg-secondary/10 text-secondary px-2 py-0.5 rounded-full capitalize">
                      {s.replace(/-/g, ' ')}
                    </span>
                  ))}
                  {laborer.rating > 0 && (
                    <span className="text-xs flex items-center gap-0.5 text-yellow-600">
                      <Star size={10} className="fill-yellow-500 text-yellow-500" />
                      {laborer.rating.toFixed(1)}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 ml-2">
              <div className="text-right">
                <p className="font-semibold text-sm text-primary">
                  ₹{laborer.wageAmount}
                </p>
                <p className="text-xs text-muted-foreground">/{laborer.wageType}</p>
              </div>
              <div className="flex flex-col gap-1">
                <Link
                  to="/services/labor"
                  className="text-xs bg-secondary text-secondary-foreground px-3 py-1 rounded-lg font-medium hover:bg-secondary/90 transition-colors"
                >
                  Hire
                </Link>
                <Link
                  to={`/chat?userId=${laborer.user?._id || laborer._id}&userName=${encodeURIComponent(laborer.name || laborer.user?.name || 'User')}`}
                  className="text-xs border border-border px-3 py-1 rounded-lg font-medium hover:bg-muted transition-colors text-center"
                >
                  Chat
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Farmer Dashboard Component
const FarmerDashboard: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();

  const [weather, setWeather] = useState<{
    temperature: number;
    condition: string;
    humidity: number;
    windSpeed: number;
    city?: string;
  } | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);

  const [marketPrices, setMarketPrices] = useState(mockMarketPrices);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const location = user?.location || 'Delhi';
        const res = await fetch(`${API_CONFIG.BASE_URL}/weather/current?location=${encodeURIComponent(location)}`);
        const data = await res.json();
        if (data.success && data.current) {
          setWeather({
            temperature: data.current.temperature,
            condition: data.current.condition,
            humidity: data.current.humidity,
            windSpeed: data.current.windSpeed,
            city: data.current.city,
          });
        } else {
          setWeather(mockWeather as any);
        }
      } catch {
        setWeather(mockWeather as any);
      } finally {
        setWeatherLoading(false);
      }
    };

    const fetchMarketPrices = async () => {
      try {
        const res = await fetch(`${API_CONFIG.ML_PYTHON_URL}/commodity/all-current-prices`);
        const data = await res.json();
        if (data.success && data.prices && data.prices.length > 0) {
          // Map ML prices to dashboard format
          const mapped = data.prices.slice(0, 5).map((p: any) => ({
            crop: p.commodity || p.crop,
            price: Math.round(p.modal_price || p.price || 0),
            unit: 'quintal',
            change: Math.round(p.price_change || 0),
            trend: (p.price_change || 0) > 0 ? 'up' : (p.price_change || 0) < 0 ? 'down' : 'stable',
          }));
          setMarketPrices(mapped);
        }
      } catch {
        // Keep mock prices as fallback
      }
    };

    fetchWeather();
    fetchMarketPrices();
  }, [user?.location]);

  const displayWeather = weather || (mockWeather as any);
  const weatherIcon = getWeatherIcon(displayWeather.condition || '');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-primary to-primary/80 rounded-3xl p-6 text-primary-foreground">
        <h1 className="text-2xl md:text-3xl font-bold mb-1">
          {t('welcome')}, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="opacity-90">Let's grow together today</p>
      </div>

      {/* Weather Card */}
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-sky to-sky/70 p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-80 mb-1">{t('weather')}</p>
              {weatherLoading ? (
                <div className="flex items-center gap-2">
                  <Loader2 size={20} className="animate-spin" />
                  <span>Loading weather...</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-5xl font-bold">{displayWeather.temperature}°</span>
                    <span className="text-lg">{displayWeather.condition}</span>
                  </div>
                  <p className="text-sm opacity-80 mt-1">
                    {displayWeather.city || user?.location || 'Set your location'}
                  </p>
                </>
              )}
            </div>
            <span className="text-6xl">{weatherIcon}</span>
          </div>
          <div className="flex gap-6 mt-4 pt-4 border-t border-white/20">
            <div className="flex items-center gap-2">
              <Droplets size={18} />
              <span className="text-sm">{displayWeather.humidity}%</span>
            </div>
            <div className="flex items-center gap-2">
              <Wind size={18} />
              <span className="text-sm">{displayWeather.windSpeed} km/h</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Create Post CTA */}
      <Card className="bg-gradient-to-r from-primary/5 to-secondary/5 border-primary/20">
        <CardContent className="p-4 flex items-center justify-between">
          <div>
            <h3 className="font-bold">Sell your produce</h3>
            <p className="text-sm text-muted-foreground">Post crops, equipment, or services</p>
          </div>
          <Button variant="farmer" asChild>
            <Link to="/marketplace/create">
              <Plus size={18} className="mr-2" />
              Create Post
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">{t('services')}</h2>
          <Link to="/services" className="text-primary text-sm font-medium flex items-center gap-1">
            {t('viewAll')} <ArrowRight size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {quickActions.map(({ path, icon: Icon, labelKey, color }) => (
            <Link key={path} to={path}>
              <Card className="group hover:shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer">
                <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                  <div className={`w-12 h-12 rounded-2xl ${color} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                    <Icon size={24} className="text-white" />
                  </div>
                  <span className="text-xs font-medium text-foreground line-clamp-2">{t(labelKey)}</span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Market Prices */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">{t('marketplace')}</h2>
          <Link to="/marketplace" className="text-primary text-sm font-medium flex items-center gap-1">
            {t('viewAll')} <ArrowRight size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {marketPrices.map((item) => (
            <Card key={item.crop} className="overflow-hidden">
              <CardContent className="p-4">
                <p className="font-medium text-foreground">{item.crop}</p>
                <p className="text-2xl font-bold mt-1">₹{item.price}</p>
                <p className="text-xs text-muted-foreground">per {item.unit}</p>
                <div className={`flex items-center gap-1 mt-2 text-sm font-medium ${item.trend === 'up' ? 'text-success' :
                  item.trend === 'down' ? 'text-destructive' : 'text-muted-foreground'
                  }`}>
                  {item.trend === 'up' ? '↑' : item.trend === 'down' ? '↓' : '→'}
                  <span>₹{Math.abs(item.change)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Available Laborers */}
      <AvailableLaborersSection />

      {/* AI Advisor CTA */}
      <Card className="bg-gradient-to-r from-primary/10 to-accent/10 border-primary/20">
        <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center">
              <MessageSquare size={28} className="text-primary-foreground" />
            </div>
            <div>
              <h3 className="text-lg font-bold">{t('aiAdvisor')}</h3>
              <p className="text-muted-foreground text-sm">Ask anything about farming</p>
            </div>
          </div>
          <Button variant="farmer" size="lg" asChild>
            <Link to="/ai-advisor">
              Start Chat <ArrowRight size={18} />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

// Main Dashboard with role-based rendering
const Dashboard: React.FC = () => {
  const { user } = useAuth();

  // Render role-specific dashboard
  switch (user?.role) {
    case 'labor':
      return <LaborDashboard />;
    case 'doctor':
      return <DoctorDashboard />;
    case 'shop':
      return <ShopDashboard />;
    case 'transporter':
      return <TransporterDashboard />;
    case 'farmer':
    default:
      return <FarmerDashboard />;
  }
};

export default Dashboard;
