import React, { useState, useEffect } from 'react';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ScatterChart, Scatter } from 'recharts';
import { TrendingUp, TrendingDown, AlertCircle, Zap, Target, Shield, Clock, Eye } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface HistoricalData {
  date: string;
  modal_price: number;
  min_price: number;
  max_price: number;
}

interface PredictionData {
  day: number;
  predicted_price: number;
  confidence: number;
}

interface RecommendationData {
  action: string;
  insight: string;
  price_change_percentage: number;
  risk_level: string;
}

const MarketAdvancedAnalytics: React.FC = () => {
  const [commodity, setCommodity] = useState('Rice');
  const [historicalData, setHistoricalData] = useState<HistoricalData[]>([]);
  const [predictionData, setPredictionData] = useState<PredictionData[]>([]);
  const [recommendation, setRecommendation] = useState<RecommendationData | null>(null);
  const [loading, setLoading] = useState(false);
  const [volatilityMetrics, setVolatilityMetrics] = useState({
    volatility: 0,
    avgPrice: 0,
    minPrice: 0,
    maxPrice: 0,
    priceRange: 0
  });

  useEffect(() => {
    analyzeMarket();
  }, [commodity]);

  const analyzeMarket = async () => {
    setLoading(true);
    try {
      // Fetch historical data
      const histResponse = await fetch(`http://localhost:5002/api/ml/market/commodity/${commodity}/history?days=90`);
      const histData = await histResponse.json();
      
      if (histData.success && histData.data) {
        setHistoricalData(histData.data);
        
        // Calculate volatility metrics
        const prices = histData.data.map((d: any) => d.modal_price);
        const avgPrice = prices.reduce((a: number, b: number) => a + b, 0) / prices.length;
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        const std = Math.sqrt(prices.reduce((sq: number, n: number) => sq + Math.pow(n - avgPrice, 2), 0) / prices.length);
        const volatility = (std / avgPrice) * 100;
        
        setVolatilityMetrics({
          volatility: parseFloat(volatility.toFixed(2)),
          avgPrice: parseFloat(avgPrice.toFixed(2)),
          minPrice: parseFloat(minPrice.toFixed(2)),
          maxPrice: parseFloat(maxPrice.toFixed(2)),
          priceRange: parseFloat((maxPrice - minPrice).toFixed(2))
        });
      }

      // Fetch prediction data
      const predResponse = await fetch(`http://localhost:5002/api/ml/market/predict/${commodity}?days=30`);
      const predData = await predResponse.json();
      
      if (predData.success && predData.data?.predictions) {
        setPredictionData(predData.data.predictions);
        
        // Get recommendation
        const recResponse = await fetch(`http://localhost:5002/api/ml/market/recommendation/${commodity}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            current_price: predData.data.current_price,
            predicted_price: predData.data.predictions[6]?.predicted_price || predData.data.current_price,
            volatility: predData.data.volatility
          })
        });
        
        const recData = await recResponse.json();
        if (recData.success) {
          setRecommendation(recData.recommendation);
        }
      }
    } catch (error) {
      console.error('Error analyzing market:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'BUY':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'SELL':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'HOLD':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'high':
        return 'text-red-600 bg-red-50';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50';
      case 'low':
        return 'text-green-600 bg-green-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">Advanced Market Analytics</h2>
        <Button onClick={analyzeMarket} disabled={loading}>
          {loading ? 'Analyzing...' : 'Refresh Analysis'}
        </Button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card className="shadow">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 font-medium">Avg Price</p>
                <p className="text-2xl font-bold text-blue-600">₹{volatilityMetrics.avgPrice}</p>
              </div>
              <Eye className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 font-medium">Min Price</p>
                <p className="text-2xl font-bold text-red-600">₹{volatilityMetrics.minPrice}</p>
              </div>
              <TrendingDown className="w-8 h-8 text-red-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 font-medium">Max Price</p>
                <p className="text-2xl font-bold text-green-600">₹{volatilityMetrics.maxPrice}</p>
              </div>
              <TrendingUp className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 font-medium">Price Range</p>
                <p className="text-2xl font-bold text-purple-600">₹{volatilityMetrics.priceRange}</p>
              </div>
              <Zap className="w-8 h-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>

        <Card className={`shadow ${volatilityMetrics.volatility > 15 ? 'border-l-4 border-red-500' : volatilityMetrics.volatility > 8 ? 'border-l-4 border-yellow-500' : 'border-l-4 border-green-500'}`}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 font-medium">Volatility</p>
                <p className="text-2xl font-bold text-orange-600">{volatilityMetrics.volatility}%</p>
              </div>
              <AlertCircle className="w-8 h-8 text-orange-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Historical Price Trend */}
      <Card className="shadow">
        <CardHeader>
          <CardTitle>Historical Price Trend (90 Days)</CardTitle>
          <CardDescription>Track price movements and identify patterns</CardDescription>
        </CardHeader>
        <CardContent>
          {historicalData.length > 0 ? (
            <ResponsiveContainer width="100%" height={400}>
              <AreaChart data={historicalData}>
                <defs>
                  <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip formatter={(value) => `₹${value}`} />
                <Legend />
                <Area type="monotone" dataKey="modal_price" stroke="#10b981" fillOpacity={1} fill="url(#colorPrice)" name="Modal Price" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-96 flex items-center justify-center text-gray-500">Loading historical data...</div>
          )}
        </CardContent>
      </Card>

      {/* Price Prediction & Recommendation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Prediction Chart */}
        <Card className="shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              30-Day Price Forecast
            </CardTitle>
            <CardDescription>ML-based predictions with confidence intervals</CardDescription>
          </CardHeader>
          <CardContent>
            {predictionData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={predictionData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip formatter={(value) => `₹${value}`} />
                  <Legend />
                  <Line type="monotone" dataKey="predicted_price" stroke="#f59e0b" strokeWidth={2} name="Predicted Price" dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-72 flex items-center justify-center text-gray-500">Loading predictions...</div>
            )}
          </CardContent>
        </Card>

        {/* AI Recommendation */}
        <Card className="shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" />
              AI Trading Recommendation
            </CardTitle>
            <CardDescription>Intelligent market insights & actions</CardDescription>
          </CardHeader>
          <CardContent>
            {recommendation ? (
              <div className="space-y-6">
                {/* Action Badge */}
                <div className="flex items-center gap-4">
                  <Badge className={`text-lg px-4 py-2 border ${getActionColor(recommendation.action)}`}>
                    {recommendation.action}
                  </Badge>
                  <div className="text-2xl font-bold">
                    <span className={recommendation.price_change_percentage > 0 ? 'text-green-600' : 'text-red-600'}>
                      {recommendation.price_change_percentage > 0 ? '+' : ''}{recommendation.price_change_percentage}%
                    </span>
                  </div>
                </div>

                {/* Insight */}
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm font-medium text-blue-900">{recommendation.insight}</p>
                </div>

                {/* Risk Level */}
                <div className={`p-4 rounded-lg ${getRiskColor(recommendation.risk_level)}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="w-5 h-5" />
                    <span className="font-medium">Risk Level: {recommendation.risk_level.toUpperCase()}</span>
                  </div>
                  <p className={`text-sm ${recommendation.risk_level === 'high' ? 'text-red-700' : recommendation.risk_level === 'medium' ? 'text-yellow-700' : 'text-green-700'}`}>
                    {recommendation.risk_level === 'high' && 'High market volatility. Exercise caution.'}
                    {recommendation.risk_level === 'medium' && 'Moderate volatility. Consider diversification.'}
                    {recommendation.risk_level === 'low' && 'Stable market conditions. Good opportunity.'}
                  </p>
                </div>

                {/* Action Items */}
                <div className="pt-4 border-t">
                  <h4 className="font-semibold text-gray-800 mb-3">Recommended Actions:</h4>
                  <ul className="space-y-2 text-sm text-gray-700">
                    {recommendation.action === 'BUY' && (
                      <>
                        <li>✓ Market trend is favorable for purchases</li>
                        <li>✓ Expected price increase in coming days</li>
                        <li>✓ Recommended action: Buy in bulk now</li>
                      </>
                    )}
                    {recommendation.action === 'SELL' && (
                      <>
                        <li>✓ Market prices expected to decline</li>
                        <li>✓ Current prices near peak levels</li>
                        <li>✓ Recommended action: Sell now</li>
                      </>
                    )}
                    {recommendation.action === 'HOLD' && (
                      <>
                        <li>✓ Market conditions stable</li>
                        <li>✓ Minor price fluctuations expected</li>
                        <li>✓ Recommended action: Maintain current position</li>
                      </>
                    )}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="h-96 flex items-center justify-center text-gray-500">Loading recommendation...</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Confidence Metrics */}
      {predictionData.length > 0 && (
        <Card className="shadow">
          <CardHeader>
            <CardTitle>Prediction Confidence Analysis</CardTitle>
            <CardDescription>Trust scores for predicted prices at different time horizons</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" name="Days Ahead" />
                <YAxis dataKey="confidence" name="Confidence Score" domain={[0, 1]} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} formatter={(value) => `${(value * 100).toFixed(0)}%`} />
                <Scatter name="Confidence" data={predictionData} fill="#8b5cf6" />
              </ScatterChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default MarketAdvancedAnalytics;
