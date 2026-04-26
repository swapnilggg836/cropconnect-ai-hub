"""
Market Analytics API Routes
Endpoints for commodity data, price predictions, and market trends
"""

from flask import Blueprint, request, jsonify
from app.services.market_service import MarketDataService, PricePredictionService
import logging

logger = logging.getLogger(__name__)

market_bp = Blueprint('market', __name__)
market_service = MarketDataService()
prediction_service = PricePredictionService()


@market_bp.route('/commodity/fetch', methods=['GET'])
def fetch_commodity_data():
    """Fetch real-time commodity data from Agmarknet API"""
    try:
        market = request.args.get('market')
        commodity = request.args.get('commodity')
        state = request.args.get('state')
        limit = int(request.args.get('limit', 100))
        
        result = market_service.fetch_commodity_data(
            market=market,
            commodity=commodity,
            state=state,
            limit=limit
        )
        
        return jsonify(result)
    
    except Exception as e:
        logger.error(f"Error fetching commodity data: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@market_bp.route('/gainers-losers', methods=['GET'])
def get_gainers_losers():
    """Get top gainers and losers commodities"""
    try:
        days = int(request.args.get('days', 7))
        
        result = market_service.calculate_top_gainers_losers(days=days)
        
        return jsonify(result)
    
    except Exception as e:
        logger.error(f"Error getting gainers/losers: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@market_bp.route('/commodity/<commodity>/history', methods=['GET'])
def get_commodity_history(commodity):
    """Get historical price data for a commodity"""
    try:
        state = request.args.get('state')
        days = int(request.args.get('days', 180))
        
        result = market_service.get_commodity_history(
            commodity=commodity,
            state=state,
            days=days
        )
        
        return jsonify(result)
    
    except Exception as e:
        logger.error(f"Error getting commodity history: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@market_bp.route('/commodity/<commodity>/state-comparison', methods=['GET'])
def get_state_comparison(commodity):
    """Compare prices across states for a commodity"""
    try:
        days = int(request.args.get('days', 30))
        
        result = market_service.get_state_comparison(
            commodity=commodity,
            days=days
        )
        
        return jsonify(result)
    
    except Exception as e:
        logger.error(f"Error getting state comparison: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@market_bp.route('/commodity/<commodity>/seasonal', methods=['GET'])
def get_seasonal_analytics(commodity):
    """Get seasonal price patterns for a commodity"""
    try:
        years = int(request.args.get('years', 3))
        
        result = market_service.get_seasonal_analytics(
            commodity=commodity,
            years=years
        )
        
        return jsonify(result)
    
    except Exception as e:
        logger.error(f"Error getting seasonal analytics: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@market_bp.route('/predict/<commodity>', methods=['GET'])
def predict_prices(commodity):
    """Predict future prices for a commodity"""
    try:
        state = request.args.get('state')
        days_ahead = int(request.args.get('days', 7))
        
        if days_ahead not in [7, 30]:
            return jsonify({
                'success': False,
                'error': 'Days must be 7 or 30'
            }), 400
        
        result = prediction_service.predict_prices(
            commodity=commodity,
            state=state,
            days_ahead=days_ahead
        )
        
        return jsonify(result)
    
    except Exception as e:
        logger.error(f"Error predicting prices: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@market_bp.route('/recommendation/<commodity>', methods=['POST'])
def get_ai_recommendation(commodity):
    """Get AI-based trading recommendation for a commodity"""
    try:
        data = request.get_json()
        
        current_price = float(data.get('current_price', 0))
        predicted_price = float(data.get('predicted_price', 0))
        volatility = float(data.get('volatility', 0))
        
        if current_price <= 0 or predicted_price <= 0:
            return jsonify({
                'success': False,
                'error': 'Invalid price data'
            }), 400
        
        recommendation = prediction_service.get_ai_recommendation(
            commodity=commodity,
            current_price=current_price,
            predicted_price=predicted_price,
            volatility=volatility
        )
        
        return jsonify({
            'success': True,
            'commodity': commodity,
            'recommendation': recommendation
        })
    
    except Exception as e:
        logger.error(f"Error getting recommendation: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@market_bp.route('/dashboard-summary', methods=['GET'])
def get_dashboard_summary():
    """Get comprehensive dashboard summary with all market insights"""
    try:
        commodity = request.args.get('commodity', 'Rice')
        state = request.args.get('state')
        
        # Get multiple data points
        gainers_losers = market_service.calculate_top_gainers_losers(days=7)
        commodity_history = market_service.get_commodity_history(commodity, state, days=90)
        state_comparison = market_service.get_state_comparison(commodity, days=30)
        seasonal = market_service.get_seasonal_analytics(commodity, years=3)
        prediction = prediction_service.predict_prices(commodity, state, days_ahead=7)
        
        # Get ML commodity forecast data
        commodity_forecast = None
        commodity_winners = []
        commodity_losers = []
        try:
            from app.services.commodity_predictor import get_predictor
            predictor = get_predictor()
            forecast = predictor.get_forecast(commodity, months=6)
            if forecast:
                commodity_forecast = forecast
            commodity_winners = predictor.get_top_winners(5)
            commodity_losers = predictor.get_top_losers(5)
        except Exception as ce:
            logger.warning(f"Commodity predictor unavailable: {ce}")
        
        dashboard_data = {
            'success': True,
            'commodity': commodity,
            'summary': {
                'gainers': commodity_winners if commodity_winners else gainers_losers.get('gainers', [])[:5],
                'losers': commodity_losers if commodity_losers else gainers_losers.get('losers', [])[:5],
                'state_comparison': state_comparison.get('states', []),
                'seasonal_data': seasonal.get('seasonal_data', []),
                'predictions': prediction.get('data', {}).get('predictions', []) if prediction.get('success') else [],
                'commodity_forecast': commodity_forecast
            }
        }
        
        return jsonify(dashboard_data)
    
    except Exception as e:
        logger.error(f"Error getting dashboard summary: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500
