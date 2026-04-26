import React, { useState, useEffect } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Activity, AlertCircle, RefreshCw, Filter, Download, Loader, Cloud, Droplets, Wind, Eye, Gauge, Search, MapPin, BarChart3, ArrowUpRight, ArrowDownRight, Calendar, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { aiApi, API_CONFIG } from '@/services/api';

interface ForecastItem {
  month: string;
  price: number;
  change_percent: number;
  wpi: number;
}

interface CommodityForecast {
  commodity: string;
  current_price: number;
  current_month: string;
  forecast: ForecastItem[];
  best_month: { price: number; month: string; change: number };
  worst_month: { price: number; month: string; change: number };
}

interface WinnerLoser {
  commodity: string;
  price: number;
  change_percent: number;
}

interface MarketSearchResult {
  State: string;
  District: string;
  Market: string;
  Commodity: string;
  ModalPrice?: number;
  MinPrice?: number;
  MaxPrice?: number;
  Variety?: string;
}

interface WeatherData {
  city: string;
  temperature: number;
  description: string;
  humidity: number;
  windSpeed: number;
  visibility: number;
  pressure: number;
  feelsLike: number;
}

interface DashboardData {
  gainers: WinnerLoser[];
  losers: WinnerLoser[];
  state_comparison: Array<{ _id: string; avg_modal_price: number; min_price: number; max_price: number; count: number }>;
  seasonal_data: Array<{ month: string; avg_modal_price: number; avg_min_price: number; avg_max_price: number }>;
  predictions: { day: number; predicted_price: number; confidence: number }[];
  commodity_forecast: CommodityForecast | null;
}

const COMMODITIES = [
  'Arhar', 'Bajra', 'Barley', 'Copra', 'Cotton', 'Sesamum', 'Gram',
  'Groundnut', 'Jowar', 'Maize', 'Masoor', 'Moong', 'Niger', 'Paddy',
  'Ragi', 'Rape', 'Jute', 'Safflower', 'Soyabean', 'Sugarcane',
  'Sunflower', 'Urad', 'Wheat'
];

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
];

const STATE_CAPITALS: { [key: string]: { lat: number; lon: number } } = {
  'Andhra Pradesh': { lat: 13.1939, lon: 79.8645 },
  'Assam': { lat: 26.1445, lon: 91.7362 },
  'Bihar': { lat: 25.5941, lon: 85.1376 },
  'Gujarat': { lat: 23.1815, lon: 72.6340 },
  'Haryana': { lat: 29.1395, lon: 77.6067 },
  'Karnataka': { lat: 15.3175, lon: 75.7139 },
  'Kerala': { lat: 8.5241, lon: 76.9366 },
  'Madhya Pradesh': { lat: 23.1815, lon: 79.9864 },
  'Maharashtra': { lat: 19.0760, lon: 72.8777 },
  'Odisha': { lat: 20.2961, lon: 85.8245 },
  'Punjab': { lat: 31.5497, lon: 74.3436 },
  'Rajasthan': { lat: 26.9124, lon: 75.7873 },
  'Tamil Nadu': { lat: 13.0827, lon: 80.2707 },
  'Telangana': { lat: 17.3850, lon: 78.4867 },
  'Uttar Pradesh': { lat: 26.8467, lon: 80.9462 },
  'West Bengal': { lat: 22.5726, lon: 88.3639 }
};

const MarketAnalyticsDashboard: React.FC = () => {
  const [selectedCommodity, setSelectedCommodity] = useState('Wheat');
  const [selectedState, setSelectedState] = useState('');
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MarketSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const { toast } = useToast();

  const fetchWeatherData = async () => {
    setWeatherLoading(true);
    try {
      const state = selectedState || 'Maharashtra';
      const coords = STATE_CAPITALS[state];
      if (!coords) return;

      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${coords.lat}&lon=${coords.lon}&appid=a9d69e58e2534b348b435659250711&units=metric`
      );
      if (!response.ok) throw new Error('Failed to fetch weather data');
      const data = await response.json();
      setWeatherData({
        city: data.name,
        temperature: Math.round(data.main.temp),
        description: data.weather[0].main,
        humidity: data.main.humidity,
        windSpeed: Math.round(data.wind.speed * 10) / 10,
        visibility: Math.round(data.visibility / 1000),
        pressure: data.main.pressure,
        feelsLike: Math.round(data.main.feels_like)
      });
    } catch (err) {
      console.error('Weather fetch error:', err);
    } finally {
      setWeatherLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchWeatherData();
  }, [selectedCommodity, selectedState]);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        commodity: selectedCommodity,
        ...(selectedState && { state: selectedState })
      });

      const response = await fetch(
        `${API_CONFIG.ML_PYTHON_URL}/market/dashboard-summary?${params}`,
        { headers: { 'Content-Type': 'application/json' } }
      );

      if (!response.ok) throw new Error('Failed to fetch data');
      const data = await response.json();
      if (data.success) {
        setDashboardData(data.summary);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
      toast({ title: 'Error', description: 'Failed to load market data', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleMarketSearch = async () => {
    if (!searchQuery || searchQuery.length < 2) return;
    setSearching(true);
    try {
      const result = await aiApi.searchMarkets(searchQuery, 30);
      if (result.success) {
        setSearchResults(result.data || []);
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to search markets', variant: 'destructive' });
    } finally {
      setSearching(false);
    }
  };

  const tabs = [
    { id: 'overview', label: '📊 Overview', icon: BarChart3 },
    { id: 'forecast', label: '📈 Forecast', icon: TrendingUp },
    { id: 'markets', label: '🏪 APMC Markets', icon: MapPin },
    { id: 'compare', label: '⚖️ Compare', icon: Filter },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-green-50 p-4 md:p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-green-700 to-blue-600 bg-clip-text text-transparent mb-2">
          🌾 Agricultural Market Analytics
        </h1>
        <p className="text-gray-600">Real-time APMC mandi prices, ML predictions & commodity forecasts</p>
      </div>

      {/* Weather Strip */}
      {weatherData && (
        <Card className="mb-6 bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-200 shadow-md">
          <CardContent className="py-3 px-4">
            <div className="flex flex-wrap items-center gap-4 md:gap-6 text-sm">
              <span className="flex items-center gap-1 font-medium text-blue-700">
                <Cloud className="w-4 h-4" /> {weatherData.city}
              </span>
              <span className="font-bold text-blue-600">{weatherData.temperature}°C</span>
              <span className="text-gray-600">{weatherData.description}</span>
              <span className="flex items-center gap-1 text-green-600"><Droplets className="w-3 h-3" /> {weatherData.humidity}%</span>
              <span className="flex items-center gap-1 text-purple-600"><Wind className="w-3 h-3" /> {weatherData.windSpeed} m/s</span>
              <span className="flex items-center gap-1 text-yellow-600"><Eye className="w-3 h-3" /> {weatherData.visibility} km</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Commodity</label>
          <Select value={selectedCommodity} onValueChange={setSelectedCommodity}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {COMMODITIES.map(c => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">State (Optional)</label>
          <Select value={selectedState} onValueChange={setSelectedState}>
            <SelectTrigger><SelectValue placeholder="All States" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="">All States</SelectItem>
              {INDIAN_STATES.map(s => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end">
          <Button onClick={fetchDashboardData} disabled={loading} className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800">
            {loading ? <Loader className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            {loading ? 'Loading...' : 'Refresh'}
          </Button>
        </div>
        <div className="flex items-end">
          <Button variant="outline" className="w-full">
            <Download className="w-4 h-4 mr-2" /> Export
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {tabs.map(tab => (
          <Button
            key={tab.id}
            variant={activeTab === tab.id ? 'default' : 'outline'}
            className={`flex-shrink-0 ${activeTab === tab.id ? 'bg-green-600 hover:bg-green-700' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <>
          {dashboardData ? (
            <>
              {/* Top Gainers & Losers */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <Card className="border border-green-200 shadow-lg">
                  <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-200 py-3">
                    <CardTitle className="flex items-center gap-2 text-green-700 text-lg">
                      <ArrowUpRight className="w-5 h-5" />
                      Top Gainers (ML Predicted)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4">
                    {dashboardData.gainers?.length > 0 ? (
                      <div className="space-y-3">
                        {dashboardData.gainers.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200 hover:shadow-sm transition-shadow">
                            <div>
                              <p className="font-semibold text-gray-800">{item.commodity}</p>
                              <p className="text-sm text-gray-600">₹{item.price?.toFixed(2)} / quintal</p>
                            </div>
                            <Badge className="bg-green-600 hover:bg-green-700">
                              +{item.change_percent?.toFixed(2)}%
                            </Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500 text-center py-6">No data available</p>
                    )}
                  </CardContent>
                </Card>

                <Card className="border border-red-200 shadow-lg">
                  <CardHeader className="bg-gradient-to-r from-red-50 to-rose-50 border-b border-red-200 py-3">
                    <CardTitle className="flex items-center gap-2 text-red-700 text-lg">
                      <ArrowDownRight className="w-5 h-5" />
                      Top Losers (ML Predicted)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4">
                    {dashboardData.losers?.length > 0 ? (
                      <div className="space-y-3">
                        {dashboardData.losers.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200 hover:shadow-sm transition-shadow">
                            <div>
                              <p className="font-semibold text-gray-800">{item.commodity}</p>
                              <p className="text-sm text-gray-600">₹{item.price?.toFixed(2)} / quintal</p>
                            </div>
                            <Badge className="bg-red-600 hover:bg-red-700">
                              {item.change_percent?.toFixed(2)}%
                            </Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500 text-center py-6">No data available</p>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {/* Seasonal Analytics */}
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="w-5 h-5" />
                      {selectedCommodity} - Seasonal Pattern
                    </CardTitle>
                    <CardDescription>Month-wise average prices (Last 3 years)</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {dashboardData.seasonal_data?.length > 0 ? (
                      <ResponsiveContainer width="100%" height={300}>
                        <AreaChart data={dashboardData.seasonal_data}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="month" />
                          <YAxis />
                          <Tooltip formatter={(value) => `₹${value}`} />
                          <Legend />
                          <Area type="monotone" dataKey="avg_modal_price" fill="#10b98133" stroke="#10b981" strokeWidth={2} name="Avg Price" />
                          <Line type="monotone" dataKey="avg_min_price" stroke="#ef4444" strokeWidth={1} strokeDasharray="5 5" name="Min" />
                          <Line type="monotone" dataKey="avg_max_price" stroke="#3b82f6" strokeWidth={1} strokeDasharray="5 5" name="Max" />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-[300px] flex items-center justify-center text-gray-500">No seasonal data available</div>
                    )}
                  </CardContent>
                </Card>

                {/* Price Prediction */}
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <DollarSign className="w-5 h-5" />
                      {selectedCommodity} - 7-Day AI Forecast
                    </CardTitle>
                    <CardDescription>ML-based price predictions with confidence scores</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {dashboardData.predictions?.length > 0 ? (
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={dashboardData.predictions}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="day" label={{ value: 'Days Ahead', position: 'insideBottomRight', offset: -5 }} />
                          <YAxis />
                          <Tooltip formatter={(value) => `₹${value}`} />
                          <Legend />
                          <Bar dataKey="predicted_price" fill="#f59e0b" name="Predicted Price" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-[300px] flex items-center justify-center text-gray-500">No prediction data available</div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* State Comparison */}
              <Card className="shadow-lg mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Filter className="w-5 h-5" />
                    State-wise Price Comparison
                  </CardTitle>
                  <CardDescription>Price variation across different states (Last 30 days)</CardDescription>
                </CardHeader>
                <CardContent>
                  {dashboardData.state_comparison?.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-100 border-b">
                          <tr>
                            <th className="text-left p-3 font-semibold">State</th>
                            <th className="text-right p-3 font-semibold">Min Price</th>
                            <th className="text-right p-3 font-semibold">Avg Price</th>
                            <th className="text-right p-3 font-semibold">Max Price</th>
                            <th className="text-right p-3 font-semibold">Records</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dashboardData.state_comparison.map((state, idx) => (
                            <tr key={idx} className="border-b hover:bg-gray-50">
                              <td className="p-3 font-medium text-gray-800">{state._id || 'N/A'}</td>
                              <td className="text-right p-3 text-red-600">₹{state.min_price?.toFixed(2)}</td>
                              <td className="text-right p-3 text-blue-600 font-semibold">₹{state.avg_modal_price?.toFixed(2)}</td>
                              <td className="text-right p-3 text-green-600">₹{state.max_price?.toFixed(2)}</td>
                              <td className="text-right p-3 text-gray-600">{state.count}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-8">No comparison data available</p>
                  )}
                </CardContent>
              </Card>
            </>
          ) : loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader className="w-12 h-12 animate-spin text-green-600 mb-4" />
              <p className="text-lg text-gray-600">Loading market analytics...</p>
            </div>
          ) : null}
        </>
      )}

      {/* Forecast Tab */}
      {activeTab === 'forecast' && (
        <ForecastTab commodity={selectedCommodity} />
      )}

      {/* APMC Markets Tab */}
      {activeTab === 'markets' && (
        <div className="space-y-6">
          {/* Search */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="w-5 h-5" />
                Search APMC Markets
              </CardTitle>
              <CardDescription>Search by state, district, or market name to find APMC mandi prices</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-3">
                <Input
                  placeholder="Search markets... e.g., Pune, Lasalgaon, Gujarat"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleMarketSearch()}
                  className="flex-1"
                />
                <Button onClick={handleMarketSearch} disabled={searching} className="bg-green-600 hover:bg-green-700">
                  {searching ? <Loader className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span className="ml-2">Search</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Market Results ({searchResults.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-green-50 border-b">
                      <tr>
                        <th className="text-left p-3 font-semibold">State</th>
                        <th className="text-left p-3 font-semibold">District</th>
                        <th className="text-left p-3 font-semibold">Market</th>
                        <th className="text-left p-3 font-semibold">Commodity</th>
                        <th className="text-right p-3 font-semibold">Min Price</th>
                        <th className="text-right p-3 font-semibold">Modal Price</th>
                        <th className="text-right p-3 font-semibold">Max Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {searchResults.map((r, idx) => (
                        <tr key={idx} className="border-b hover:bg-green-50/50 transition-colors">
                          <td className="p-3">{r.State}</td>
                          <td className="p-3">{r.District}</td>
                          <td className="p-3 font-medium text-green-700">{r.Market}</td>
                          <td className="p-3">{r.Commodity}</td>
                          <td className="text-right p-3 text-red-600">₹{r.MinPrice}</td>
                          <td className="text-right p-3 text-blue-600 font-semibold">₹{r.ModalPrice}</td>
                          <td className="text-right p-3 text-green-600">₹{r.MaxPrice}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {searchResults.length === 0 && searchQuery && !searching && (
            <div className="text-center py-12 text-gray-500">
              <MapPin className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No markets found for "{searchQuery}". Try a different search term.</p>
            </div>
          )}
        </div>
      )}

      {/* Compare Tab - show state comparison from overview */}
      {activeTab === 'compare' && dashboardData && (
        <div className="space-y-6">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="w-5 h-5" />
                {selectedCommodity} - State-wise Price Comparison
              </CardTitle>
              <CardDescription>Compare prices across different states</CardDescription>
            </CardHeader>
            <CardContent>
              {dashboardData.state_comparison?.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={dashboardData.state_comparison.slice(0, 10)} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="_id" type="category" width={120} />
                      <Tooltip formatter={(value) => `₹${value}`} />
                      <Legend />
                      <Bar dataKey="min_price" fill="#ef4444" name="Min Price" />
                      <Bar dataKey="avg_modal_price" fill="#3b82f6" name="Avg Price" />
                      <Bar dataKey="max_price" fill="#10b981" name="Max Price" />
                    </BarChart>
                  </ResponsiveContainer>

                  <div className="overflow-x-auto mt-6">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-100 border-b">
                        <tr>
                          <th className="text-left p-3 font-semibold">State</th>
                          <th className="text-right p-3 font-semibold">Min</th>
                          <th className="text-right p-3 font-semibold">Average</th>
                          <th className="text-right p-3 font-semibold">Max</th>
                          <th className="text-right p-3 font-semibold">Records</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboardData.state_comparison.map((s, i) => (
                          <tr key={i} className="border-b hover:bg-gray-50">
                            <td className="p-3 font-medium">{s._id}</td>
                            <td className="text-right p-3 text-red-600">₹{s.min_price?.toFixed(0)}</td>
                            <td className="text-right p-3 text-blue-600 font-semibold">₹{s.avg_modal_price?.toFixed(0)}</td>
                            <td className="text-right p-3 text-green-600">₹{s.max_price?.toFixed(0)}</td>
                            <td className="text-right p-3 text-gray-500">{s.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <p className="text-gray-500 text-center py-8">No comparison data available</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Footer */}
      <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-green-50 rounded-lg border border-blue-200">
        <h3 className="font-semibold text-gray-800 mb-3">💡 Market Insights & Features</h3>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-gray-700">
          <li>✓ ML-powered commodity price predictions (Decision Tree + Random Forest)</li>
          <li>✓ APMC mandi search across India from real dataset</li>
          <li>✓ 6/12-month price forecasts for 23 commodities</li>
          <li>✓ State-wise and market-wise price comparisons</li>
          <li>✓ Top gainers & losers based on ML predictions</li>
          <li>✓ Best month to sell recommendation</li>
        </ul>
      </div>
    </div>
  );
};

// Forecast Tab Component
const ForecastTab: React.FC<{ commodity: string }> = ({ commodity }) => {
  const [forecast, setForecast] = useState<CommodityForecast | null>(null);
  const [loadingForecast, setLoadingForecast] = useState(false);
  const [forecastMonths, setForecastMonths] = useState(6);

  useEffect(() => {
    fetchForecast();
  }, [commodity, forecastMonths]);

  const fetchForecast = async () => {
    setLoadingForecast(true);
    try {
      const result = await aiApi.getCommodityForecast(commodity, forecastMonths);
      if (result.success) {
        setForecast(result);
      }
    } catch {
      console.error('Failed to load forecast');
    } finally {
      setLoadingForecast(false);
    }
  };

  if (loadingForecast) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <Loader className="w-12 h-12 animate-spin text-green-600 mb-4" />
        <p className="text-gray-600">Loading {commodity} forecast...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Forecast Period Toggle */}
      <div className="flex gap-2">
        <Button
          variant={forecastMonths === 6 ? 'default' : 'outline'}
          onClick={() => setForecastMonths(6)}
          className={forecastMonths === 6 ? 'bg-green-600' : ''}
        >
          <Calendar className="w-4 h-4 mr-1" /> 6 Months
        </Button>
        <Button
          variant={forecastMonths === 12 ? 'default' : 'outline'}
          onClick={() => setForecastMonths(12)}
          className={forecastMonths === 12 ? 'bg-green-600' : ''}
        >
          <Calendar className="w-4 h-4 mr-1" /> 12 Months
        </Button>
      </div>

      {forecast ? (
        <>
          {/* Current Price & Best/Worst Month */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 shadow-lg">
              <CardContent className="pt-6 text-center">
                <p className="text-sm text-blue-600 mb-1">Current Price</p>
                <p className="text-3xl font-bold text-blue-800">₹{forecast.current_price?.toFixed(0)}</p>
                <p className="text-xs text-gray-500 mt-1">{forecast.current_month} • per quintal</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-green-50 to-emerald-100 border-green-200 shadow-lg">
              <CardContent className="pt-6 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Star className="w-4 h-4 text-green-600" />
                  <p className="text-sm text-green-600">Best Month to Sell</p>
                </div>
                <p className="text-3xl font-bold text-green-800">₹{forecast.best_month?.price?.toFixed(0)}</p>
                <p className="text-xs text-gray-500 mt-1">{forecast.best_month?.month}</p>
                <Badge className="mt-2 bg-green-600">+{forecast.best_month?.change?.toFixed(1)}%</Badge>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-red-50 to-rose-100 border-red-200 shadow-lg">
              <CardContent className="pt-6 text-center">
                <p className="text-sm text-red-600 mb-1">Worst Month</p>
                <p className="text-3xl font-bold text-red-800">₹{forecast.worst_month?.price?.toFixed(0)}</p>
                <p className="text-xs text-gray-500 mt-1">{forecast.worst_month?.month}</p>
                <Badge className="mt-2 bg-red-600">{forecast.worst_month?.change?.toFixed(1)}%</Badge>
              </CardContent>
            </Card>
          </div>

          {/* Forecast Chart */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                {commodity} - {forecastMonths}-Month Price Forecast
              </CardTitle>
              <CardDescription>ML-predicted prices using Decision Tree regression on historical WPI data</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={forecast.forecast}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip
                    formatter={(value: number, name: string) => {
                      if (name === 'price') return [`₹${value.toFixed(0)}`, 'Predicted Price'];
                      return [value, name];
                    }}
                  />
                  <Legend />
                  <Area type="monotone" dataKey="price" fill="#10b98133" stroke="#10b981" strokeWidth={2} name="Predicted Price (₹/quintal)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Detailed Forecast Table */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Detailed Month-wise Forecast</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-green-50 border-b">
                    <tr>
                      <th className="text-left p-3 font-semibold">Month</th>
                      <th className="text-right p-3 font-semibold">Predicted Price</th>
                      <th className="text-right p-3 font-semibold">WPI</th>
                      <th className="text-right p-3 font-semibold">Change</th>
                      <th className="text-center p-3 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {forecast.forecast.map((f, idx) => (
                      <tr key={idx} className="border-b hover:bg-green-50/50">
                        <td className="p-3 font-medium">{f.month}</td>
                        <td className="text-right p-3 font-semibold">₹{f.price?.toFixed(0)}</td>
                        <td className="text-right p-3 text-gray-600">{f.wpi}</td>
                        <td className={`text-right p-3 font-medium ${f.change_percent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {f.change_percent >= 0 ? '+' : ''}{f.change_percent?.toFixed(2)}%
                        </td>
                        <td className="text-center p-3">
                          <Badge
                            variant={f.change_percent > 3 ? 'default' : f.change_percent < -3 ? 'destructive' : 'secondary'}
                            className={f.change_percent > 3 ? 'bg-green-600' : ''}
                          >
                            {f.change_percent > 3 ? 'SELL' : f.change_percent < -3 ? 'BUY' : 'HOLD'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <div className="text-center py-12 text-gray-500">
          <TrendingUp className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>Select a commodity to view forecast</p>
        </div>
      )}
    </div>
  );
};

export default MarketAnalyticsDashboard;
