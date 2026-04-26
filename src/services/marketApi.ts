/**
 * Market Analytics API Service
 * Handles all API calls to the market analytics backend
 */

interface CommodityData {
  commodity: string;
  percentage_change?: number;
  old_price?: number;
  new_price?: number;
  count?: number;
  [key: string]: any;
}

interface PredictionData {
  day: number;
  predicted_price: number;
  confidence: number;
  date?: string;
}

interface StateComparison {
  _id: string;
  avg_modal_price: number;
  min_price: number;
  max_price: number;
  count: number;
}

interface SeasonalData {
  month: string;
  avg_modal_price: number;
  avg_min_price: number;
  avg_max_price: number;
  count?: number;
}

const API_BASE_URL = 'http://localhost:5002/api/ml/market';

export const marketAnalyticsApi = {
  // Fetch real-time commodity data
  async fetchCommodityData(
    commodity?: string,
    state?: string,
    market?: string,
    limit: number = 100
  ) {
    const params = new URLSearchParams();
    if (commodity) params.append('commodity', commodity);
    if (state) params.append('state', state);
    if (market) params.append('market', market);
    params.append('limit', limit.toString());

    const response = await fetch(`${API_BASE_URL}/commodity/fetch?${params}`);
    if (!response.ok) throw new Error('Failed to fetch commodity data');
    return response.json();
  },

  // Get top gainers and losers
  async getGainersLosers(days: number = 7) {
    const response = await fetch(`${API_BASE_URL}/gainers-losers?days=${days}`);
    if (!response.ok) throw new Error('Failed to fetch gainers/losers');
    return response.json();
  },

  // Get historical commodity data
  async getCommodityHistory(
    commodity: string,
    state?: string,
    days: number = 180
  ) {
    const params = new URLSearchParams();
    if (state) params.append('state', state);
    params.append('days', days.toString());

    const response = await fetch(
      `${API_BASE_URL}/commodity/${commodity}/history?${params}`
    );
    if (!response.ok) throw new Error('Failed to fetch commodity history');
    return response.json();
  },

  // Get state-wise price comparison
  async getStateComparison(commodity: string, days: number = 30) {
    const response = await fetch(
      `${API_BASE_URL}/commodity/${commodity}/state-comparison?days=${days}`
    );
    if (!response.ok) throw new Error('Failed to fetch state comparison');
    return response.json();
  },

  // Get seasonal analytics
  async getSeasonalAnalytics(commodity: string, years: number = 3) {
    const response = await fetch(
      `${API_BASE_URL}/commodity/${commodity}/seasonal?years=${years}`
    );
    if (!response.ok) throw new Error('Failed to fetch seasonal analytics');
    return response.json();
  },

  // Get price predictions
  async getPricePrediction(commodity: string, state?: string, days: number = 7) {
    const params = new URLSearchParams();
    if (state) params.append('state', state);
    params.append('days', days.toString());

    const response = await fetch(
      `${API_BASE_URL}/predict/${commodity}?${params}`
    );
    if (!response.ok) throw new Error('Failed to fetch price prediction');
    return response.json();
  },

  // Get AI recommendation
  async getRecommendation(
    commodity: string,
    currentPrice: number,
    predictedPrice: number,
    volatility: number
  ) {
    const response = await fetch(`${API_BASE_URL}/recommendation/${commodity}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        current_price: currentPrice,
        predicted_price: predictedPrice,
        volatility: volatility
      })
    });
    if (!response.ok) throw new Error('Failed to fetch recommendation');
    return response.json();
  },

  // Get comprehensive dashboard summary
  async getDashboardSummary(commodity: string = 'Rice', state?: string) {
    const params = new URLSearchParams();
    params.append('commodity', commodity);
    if (state) params.append('state', state);

    const response = await fetch(
      `${API_BASE_URL}/dashboard-summary?${params}`
    );
    if (!response.ok) throw new Error('Failed to fetch dashboard summary');
    return response.json();
  }
};

export default marketAnalyticsApi;
