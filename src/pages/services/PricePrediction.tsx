import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, BarChart, Bar } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, Activity, Loader, Calendar, Star, MapPin, Search, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { aiApi } from '@/services/api';

const COMMODITIES = [
  'Arhar', 'Bajra', 'Barley', 'Copra', 'Cotton', 'Sesamum', 'Gram',
  'Groundnut', 'Jowar', 'Maize', 'Masoor', 'Moong', 'Niger', 'Paddy',
  'Ragi', 'Rape', 'Jute', 'Safflower', 'Soyabean', 'Sugarcane',
  'Sunflower', 'Urad', 'Wheat'
];

interface ForecastEntry {
  month: string;
  price: number;
  wpi: number;
  change_percent: number;
}

interface ForecastData {
  commodity: string;
  current_price: number;
  current_month: string;
  forecast: ForecastEntry[];
  best_month: { price: number; month: string; change: number };
  worst_month: { price: number; month: string; change: number };
}

interface AllPriceEntry {
  commodity: string;
  current_price: number;
  wpi: number;
  month: string;
}

const PricePrediction: React.FC = () => {
  const [selectedCrop, setSelectedCrop] = useState('Wheat');
  const [forecastData, setForecastData] = useState<ForecastData | null>(null);
  const [allPrices, setAllPrices] = useState<AllPriceEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [allPricesLoading, setAllPricesLoading] = useState(false);
  const [forecastMonths, setForecastMonths] = useState(6);
  const [sortBy, setSortBy] = useState<'name' | 'price'>('price');
  const { toast } = useToast();

  useEffect(() => {
    loadForecast();
  }, [selectedCrop, forecastMonths]);

  useEffect(() => {
    loadAllPrices();
  }, []);

  const loadForecast = async () => {
    setLoading(true);
    try {
      const result = await aiApi.getCommodityForecast(selectedCrop, forecastMonths);
      if (result.success) {
        setForecastData(result);
      } else {
        toast({ title: 'Warning', description: 'Could not load ML forecast. Ensure the Python ML service is running.', variant: 'destructive' });
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to connect to ML service', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const loadAllPrices = async () => {
    setAllPricesLoading(true);
    try {
      const result = await aiApi.getAllCurrentPrices();
      if (result.success && result.prices) {
        setAllPrices(result.prices);
      }
    } catch {
      console.error('Failed to load all prices');
    } finally {
      setAllPricesLoading(false);
    }
  };

  const getSortedPrices = () => {
    const prices = [...allPrices];
    if (sortBy === 'price') {
      return prices.sort((a, b) => b.current_price - a.current_price);
    }
    return prices.sort((a, b) => a.commodity.localeCompare(b.commodity));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-green-50 to-blue-50 p-4 md:p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-amber-700 to-green-600 bg-clip-text text-transparent mb-2">
          🌾 Commodity Price Predictor
        </h1>
        <p className="text-gray-600">ML-powered price forecasts for 23 agricultural commodities using Decision Tree regression</p>
      </div>

      {/* Controls */}
      <Card className="mb-6 shadow-lg">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Commodity</label>
              <Select value={selectedCrop} onValueChange={setSelectedCrop}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {COMMODITIES.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Forecast Period</label>
              <Select value={String(forecastMonths)} onValueChange={(v) => setForecastMonths(Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="6">6 Months</SelectItem>
                  <SelectItem value="12">12 Months</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button onClick={loadForecast} disabled={loading} className="w-full bg-gradient-to-r from-amber-600 to-green-600 hover:from-amber-700 hover:to-green-700 text-white">
                {loading ? <Loader className="w-4 h-4 animate-spin mr-2" /> : <Activity className="w-4 h-4 mr-2" />}
                {loading ? 'Predicting...' : 'Get Prediction'}
              </Button>
            </div>
            <div className="flex items-end">
              <Button variant="outline" onClick={loadAllPrices} disabled={allPricesLoading} className="w-full">
                {allPricesLoading ? <Loader className="w-4 h-4 animate-spin mr-2" /> : <BarChart3 className="w-4 h-4 mr-2" />}
                Refresh All Prices
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <Loader className="w-12 h-12 animate-spin text-green-600 mb-4" />
          <p className="text-lg text-gray-600">Running ML model for {selectedCrop}...</p>
          <p className="text-sm text-gray-400">Applying Decision Tree regression with historical WPI data & rainfall patterns</p>
        </div>
      ) : forecastData ? (
        <>
          {/* Price Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 shadow-lg">
              <CardContent className="pt-5 text-center">
                <DollarSign className="w-6 h-6 text-blue-600 mx-auto mb-1" />
                <p className="text-xs text-blue-600">Current Price</p>
                <p className="text-2xl font-bold text-blue-800">₹{forecastData.current_price?.toFixed(0)}</p>
                <p className="text-xs text-gray-500">{forecastData.current_month}</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-green-50 to-emerald-100 border-green-200 shadow-lg">
              <CardContent className="pt-5 text-center">
                <Star className="w-6 h-6 text-green-600 mx-auto mb-1" />
                <p className="text-xs text-green-600">Best Month</p>
                <p className="text-2xl font-bold text-green-800">₹{forecastData.best_month?.price?.toFixed(0)}</p>
                <p className="text-xs text-gray-500">{forecastData.best_month?.month}</p>
                <Badge className="bg-green-600 text-xs mt-1">+{forecastData.best_month?.change?.toFixed(1)}%</Badge>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-red-50 to-rose-100 border-red-200 shadow-lg">
              <CardContent className="pt-5 text-center">
                <TrendingDown className="w-6 h-6 text-red-600 mx-auto mb-1" />
                <p className="text-xs text-red-600">Worst Month</p>
                <p className="text-2xl font-bold text-red-800">₹{forecastData.worst_month?.price?.toFixed(0)}</p>
                <p className="text-xs text-gray-500">{forecastData.worst_month?.month}</p>
                <Badge className="bg-red-600 text-xs mt-1">{forecastData.worst_month?.change?.toFixed(1)}%</Badge>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-amber-50 to-yellow-100 border-amber-200 shadow-lg">
              <CardContent className="pt-5 text-center">
                <TrendingUp className="w-6 h-6 text-amber-600 mx-auto mb-1" />
                <p className="text-xs text-amber-600">Recommendation</p>
                <p className="text-lg font-bold text-amber-800 mt-1">
                  {forecastData.best_month?.change > 5 ? 'Wait & Sell' :
                    forecastData.worst_month?.change < -5 ? 'Sell Now' : 'Hold'}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {forecastData.best_month?.change > 5
                    ? `Sell in ${forecastData.best_month.month}`
                    : forecastData.worst_month?.change < -5
                      ? 'Prices are declining'
                      : 'Market is stable'}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Forecast Chart */}
          <Card className="shadow-lg mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-600" />
                {selectedCrop} — {forecastMonths}-Month Price Forecast
              </CardTitle>
              <CardDescription>Based on WPI data, historical rainfall patterns, and Decision Tree regression</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={forecastData.forecast}>
                  <defs>
                    <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '10px', border: '1px solid #10b981' }}
                    formatter={(value: number, name: string) => {
                      if (name === 'Predicted Price') return [`₹${value.toFixed(0)}/quintal`, name];
                      return [value.toFixed(2), name];
                    }}
                  />
                  <Legend />
                  <Area type="monotone" dataKey="price" fill="url(#priceGradient)" stroke="#10b981" strokeWidth={3} name="Predicted Price" dot={{ fill: '#10b981', r: 5 }} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Month-wise Detail Table */}
          <Card className="shadow-lg mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Month-wise Predictions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-green-50 border-b-2 border-green-200">
                    <tr>
                      <th className="text-left p-3 font-semibold">Month</th>
                      <th className="text-right p-3 font-semibold">Price (₹/qt)</th>
                      <th className="text-right p-3 font-semibold">WPI</th>
                      <th className="text-right p-3 font-semibold">Change</th>
                      <th className="text-center p-3 font-semibold">Signal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {forecastData.forecast.map((f, idx) => (
                      <tr key={idx} className="border-b hover:bg-green-50/50 transition-colors">
                        <td className="p-3 font-medium">{f.month}</td>
                        <td className="text-right p-3 font-bold text-gray-800">₹{f.price?.toFixed(0)}</td>
                        <td className="text-right p-3 text-gray-500">{f.wpi?.toFixed(1)}</td>
                        <td className={`text-right p-3 font-semibold ${f.change_percent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {f.change_percent >= 0 ? '↑' : '↓'} {Math.abs(f.change_percent)?.toFixed(2)}%
                        </td>
                        <td className="text-center p-3">
                          <Badge
                            className={
                              f.change_percent > 3 ? 'bg-green-600 hover:bg-green-700' :
                                f.change_percent < -3 ? 'bg-red-600 hover:bg-red-700' :
                                  'bg-gray-500 hover:bg-gray-600'
                            }
                          >
                            {f.change_percent > 3 ? '🟢 SELL' : f.change_percent < -3 ? '🔴 BUY' : '🟡 HOLD'}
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
      ) : null}

      {/* All Commodities Current Prices */}
      <Card className="shadow-lg mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-amber-600" />
            All Commodity Prices (Current Month)
          </CardTitle>
          <CardDescription>ML-predicted current prices for all 23 commodities</CardDescription>
          <div className="flex gap-2 mt-2">
            <Button
              size="sm"
              variant={sortBy === 'price' ? 'default' : 'outline'}
              onClick={() => setSortBy('price')}
              className={sortBy === 'price' ? 'bg-amber-600 hover:bg-amber-700' : ''}
            >
              Sort by Price
            </Button>
            <Button
              size="sm"
              variant={sortBy === 'name' ? 'default' : 'outline'}
              onClick={() => setSortBy('name')}
              className={sortBy === 'name' ? 'bg-amber-600 hover:bg-amber-700' : ''}
            >
              Sort A–Z
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {allPricesLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader className="w-8 h-8 animate-spin text-amber-600 mr-3" />
              <p className="text-gray-600">Loading all commodity prices...</p>
            </div>
          ) : allPrices.length > 0 ? (
            <>
              {/* Chart */}
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={getSortedPrices()} layout="vertical" margin={{ left: 80 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="commodity" type="category" width={80} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value: number) => `₹${value.toFixed(0)}/quintal`} />
                  <Bar dataKey="current_price" fill="#f59e0b" name="Price (₹/quintal)" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>

              {/* Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mt-6">
                {getSortedPrices().map((p, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedCrop(p.commodity)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all hover:shadow-md ${selectedCrop === p.commodity
                        ? 'bg-amber-100 border-amber-400 shadow-md ring-2 ring-amber-300'
                        : 'bg-white border-gray-200 hover:border-amber-300'
                      }`}
                  >
                    <p className="text-xs text-gray-600 font-medium">{p.commodity}</p>
                    <p className="text-lg font-bold text-gray-800">₹{p.current_price?.toFixed(0)}</p>
                    <p className="text-xs text-gray-400">/quintal</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-gray-500 text-center py-6">No price data available. Ensure the Python ML service is running.</p>
          )}
        </CardContent>
      </Card>

      {/* Footer */}
      <div className="mt-6 p-5 bg-gradient-to-r from-amber-50 to-green-50 rounded-lg border border-amber-200">
        <h3 className="font-semibold text-gray-800 mb-2">📊 How This Works</h3>
        <ul className="text-sm text-gray-700 space-y-1">
          <li>• <strong>Decision Tree Regression:</strong> Trained on 7 years of monthly WPI & rainfall data per commodity</li>
          <li>• <strong>Features:</strong> Month, Year, Average Rainfall (mm) → Predicted WPI → ₹/quintal conversion</li>
          <li>• <strong>23 Commodities:</strong> Arhar, Bajra, Barley, Cotton, Gram, Jowar, Maize, Paddy, Wheat, and more</li>
          <li>• <strong>Signals:</strong> SELL when price rises &gt;3%, BUY when price drops &gt;3%, HOLD otherwise</li>
        </ul>
      </div>
    </div>
  );
};

export default PricePrediction;
