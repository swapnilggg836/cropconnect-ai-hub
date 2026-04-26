"""
Commodity Price Prediction API Routes
Endpoints for commodity forecasting, winners/losers, and APMC market search
"""

from flask import Blueprint, request, jsonify
from app.services.commodity_predictor import get_predictor
import logging

logger = logging.getLogger(__name__)

commodity_bp = Blueprint('commodity', __name__)


@commodity_bp.route('/list', methods=['GET'])
def list_commodities():
    """Get all available commodities"""
    try:
        predictor = get_predictor()
        commodities = predictor.get_commodity_list()
        return jsonify({
            'success': True,
            'commodities': commodities,
            'count': len(commodities)
        })
    except Exception as e:
        logger.error(f"Error listing commodities: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@commodity_bp.route('/current/<name>', methods=['GET'])
def get_current_price(name):
    """Get current month predicted price for a commodity"""
    try:
        predictor = get_predictor()
        result = predictor.get_current_price(name)
        if result is None:
            return jsonify({'success': False, 'error': f'Commodity not found: {name}'}), 404
        return jsonify({'success': True, **result})
    except Exception as e:
        logger.error(f"Error getting current price: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@commodity_bp.route('/forecast/<name>', methods=['GET'])
def get_forecast(name):
    """Get price forecast for a commodity"""
    try:
        months = int(request.args.get('months', 6))
        if months not in [6, 12]:
            months = 6

        predictor = get_predictor()
        result = predictor.get_forecast(name, months=months)
        if result is None:
            return jsonify({'success': False, 'error': f'Commodity not found: {name}'}), 404
        return jsonify({'success': True, **result})
    except Exception as e:
        logger.error(f"Error getting forecast: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@commodity_bp.route('/winners', methods=['GET'])
def get_winners():
    """Get top commodity gainers"""
    try:
        count = int(request.args.get('count', 5))
        predictor = get_predictor()
        winners = predictor.get_top_winners(count)
        return jsonify({
            'success': True,
            'winners': winners,
            'count': len(winners)
        })
    except Exception as e:
        logger.error(f"Error getting winners: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@commodity_bp.route('/losers', methods=['GET'])
def get_losers():
    """Get top commodity losers"""
    try:
        count = int(request.args.get('count', 5))
        predictor = get_predictor()
        losers = predictor.get_top_losers(count)
        return jsonify({
            'success': True,
            'losers': losers,
            'count': len(losers)
        })
    except Exception as e:
        logger.error(f"Error getting losers: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@commodity_bp.route('/six-month-overview', methods=['GET'])
def get_six_month_overview():
    """Get 6-month forecast overview for all commodities"""
    try:
        predictor = get_predictor()
        overview = predictor.get_six_months_forecast_all()
        return jsonify({
            'success': True,
            'overview': overview
        })
    except Exception as e:
        logger.error(f"Error getting overview: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@commodity_bp.route('/search-markets', methods=['GET'])
def search_markets():
    """Search APMC markets by state/district/market name"""
    try:
        query = request.args.get('q', '')
        limit = int(request.args.get('limit', 50))

        if not query or len(query) < 2:
            return jsonify({'success': False, 'error': 'Query must be at least 2 characters'}), 400

        predictor = get_predictor()
        result = predictor.search_markets(query, limit=limit)
        return jsonify(result)
    except Exception as e:
        logger.error(f"Error searching markets: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@commodity_bp.route('/predict-market', methods=['POST'])
def predict_market_price():
    """Predict market price using RandomForest model"""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'success': False, 'error': 'No data provided'}), 400

        predictor = get_predictor()
        result = predictor.predict_market_price(data)
        return jsonify(result)
    except Exception as e:
        logger.error(f"Error predicting market price: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@commodity_bp.route('/all-current-prices', methods=['GET'])
def get_all_current_prices():
    """Get current prices for all commodities"""
    try:
        predictor = get_predictor()
        prices = []
        for key in sorted(predictor.models.keys()):
            result = predictor.get_current_price(key)
            if result:
                prices.append(result)
        return jsonify({
            'success': True,
            'prices': prices,
            'count': len(prices)
        })
    except Exception as e:
        logger.error(f"Error getting all prices: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500
