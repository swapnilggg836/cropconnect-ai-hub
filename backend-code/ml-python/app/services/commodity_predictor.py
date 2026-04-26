"""
Commodity Price Prediction Service
Based on Crop_Prediction-master project - DecisionTree models for 23 commodities
Uses Month/Year/Rainfall to predict WPI (Wholesale Price Index), then converts to ₹ per quintal
"""

import os
import numpy as np
import pandas as pd
from datetime import datetime
from sklearn.tree import DecisionTreeRegressor
import random
import logging
import joblib

logger = logging.getLogger(__name__)

MODELS_DIR = os.path.join(os.path.dirname(__file__), '..', 'models', 'price')
COMMODITIES_DIR = os.path.join(MODELS_DIR, 'commodities')

# Monthly average rainfall (India-wide average, mm)
ANNUAL_RAINFALL = [29, 21, 37.5, 30.7, 52.6, 150, 299, 251.7, 179.2, 70.5, 39.8, 10.9]

# Base prices (₹ per quintal) used to convert WPI to actual price
BASE_PRICES = {
    "Paddy": 1245.5,
    "Arhar": 3200,
    "Bajra": 1175,
    "Barley": 980,
    "Copra": 5100,
    "Cotton": 3600,
    "Sesamum": 4200,
    "Gram": 2800,
    "Groundnut": 3700,
    "Jowar": 1520,
    "Maize": 1175,
    "Masoor": 2800,
    "Moong": 3500,
    "Niger": 3500,
    "Ragi": 1500,
    "Rape": 2500,
    "Jute": 1675,
    "Safflower": 2500,
    "Soyabean": 2200,
    "Sugarcane": 2250,
    "Sunflower": 3700,
    "Urad": 4300,
    "Wheat": 1350,
}

# Commodity CSV file mapping
COMMODITY_CSV_MAP = {
    "arhar": "Arhar.csv",
    "bajra": "Bajra.csv",
    "barley": "Barley.csv",
    "copra": "Copra.csv",
    "cotton": "Cotton.csv",
    "sesamum": "Sesamum.csv",
    "gram": "Gram.csv",
    "groundnut": "Groundnut.csv",
    "jowar": "Jowar.csv",
    "maize": "Maize.csv",
    "masoor": "Masoor.csv",
    "moong": "Moong.csv",
    "niger": "Niger.csv",
    "paddy": "Paddy.csv",
    "ragi": "Ragi.csv",
    "rape": "Rape.csv",
    "jute": "Jute.csv",
    "safflower": "Safflower.csv",
    "soyabean": "Soyabean.csv",
    "sugarcane": "Sugarcane.csv",
    "sunflower": "Sunflower.csv",
    "urad": "Urad.csv",
    "wheat": "Wheat.csv",
}


class CommodityModel:
    """Decision Tree model for a single commodity"""

    def __init__(self, csv_path, name):
        self.name = name
        try:
            dataset = pd.read_csv(csv_path)
            self.X = dataset.iloc[:, :-1].values  # Month, Year, Rainfall
            self.Y = dataset.iloc[:, 3].values    # WPI
            depth = random.randrange(7, 18)
            self.regressor = DecisionTreeRegressor(max_depth=depth)
            self.regressor.fit(self.X, self.Y)
            self.loaded = True
        except Exception as e:
            logger.error(f"Failed to load commodity model {name}: {e}")
            self.loaded = False

    def predict_wpi(self, month, year, rainfall):
        """Predict WPI for given month/year/rainfall"""
        if not self.loaded:
            return 100.0
        try:
            fsa = np.array([float(month), year, rainfall]).reshape(1, 3)
            return self.regressor.predict(fsa)[0]
        except Exception:
            return 100.0

    def get_price(self, month, year, rainfall):
        """Get actual price in ₹ per quintal"""
        wpi = self.predict_wpi(month, year, rainfall)
        base = BASE_PRICES.get(self.name.capitalize(), 1000)
        return round((wpi * base) / 100, 2)


class CommodityPredictorService:
    """Service for commodity price predictions using Decision Tree models"""

    def __init__(self):
        self.models = {}
        self._load_all_models()
        self._load_market_dataset()

    def _load_all_models(self):
        """Load all commodity models from CSV files"""
        loaded = 0
        for key, csv_file in COMMODITY_CSV_MAP.items():
            csv_path = os.path.join(COMMODITIES_DIR, csv_file)
            if os.path.exists(csv_path):
                name = key.capitalize()
                model = CommodityModel(csv_path, name)
                if model.loaded:
                    self.models[key] = model
                    loaded += 1
            else:
                logger.warning(f"CSV not found for {key}: {csv_path}")
        logger.info(f"Loaded {loaded}/{len(COMMODITY_CSV_MAP)} commodity models")

    def _load_market_dataset(self):
        """Load APMC market dataset for search functionality"""
        csv_path = os.path.join(MODELS_DIR, 'crop_prices.csv')
        try:
            if os.path.exists(csv_path):
                self.market_df = pd.read_csv(csv_path)
                # Rename columns for consistency
                self.market_df.rename(columns={
                    "Min_x0020_Price": "MinPrice",
                    "Max_x0020_Price": "MaxPrice",
                    "Modal_x0020_Price": "ModalPrice"
                }, inplace=True)
                logger.info(f"Loaded market dataset: {len(self.market_df)} records")
            else:
                self.market_df = None
                logger.warning("Market dataset not found")
        except Exception as e:
            self.market_df = None
            logger.error(f"Failed to load market dataset: {e}")

    def get_commodity_list(self):
        """Get list of all available commodities"""
        commodities = []
        for key in sorted(COMMODITY_CSV_MAP.keys()):
            name = key.capitalize()
            commodities.append({
                'key': key,
                'name': name,
                'base_price': BASE_PRICES.get(name, 0),
                'available': key in self.models
            })
        return commodities

    def get_current_price(self, commodity):
        """Get current month predicted price"""
        key = commodity.lower()
        if key not in self.models:
            return None

        now = datetime.now()
        month = now.month
        year = now.year
        rainfall = ANNUAL_RAINFALL[month - 1]

        model = self.models[key]
        price = model.get_price(month, year, rainfall)
        wpi = model.predict_wpi(month, year, rainfall)

        return {
            'commodity': commodity.capitalize(),
            'current_price': price,
            'wpi': round(wpi, 2),
            'month': now.strftime('%B %Y'),
            'base_price': BASE_PRICES.get(commodity.capitalize(), 0),
            'unit': 'quintal'
        }

    def get_forecast(self, commodity, months=6):
        """Get price forecast for next N months"""
        key = commodity.lower()
        if key not in self.models:
            return None

        model = self.models[key]
        now = datetime.now()
        current_month = now.month
        current_year = now.year
        current_rainfall = ANNUAL_RAINFALL[current_month - 1]

        # Current price
        current_wpi = model.predict_wpi(current_month, current_year, current_rainfall)
        current_price = model.get_price(current_month, current_year, current_rainfall)

        forecast = []
        max_price = {'price': 0, 'month': ''}
        min_price = {'price': float('inf'), 'month': ''}

        for i in range(1, months + 1):
            if current_month + i <= 12:
                m = current_month + i
                y = current_year
                r = ANNUAL_RAINFALL[m - 1]
            else:
                m = current_month + i - 12
                y = current_year + 1
                r = ANNUAL_RAINFALL[m - 1]

            wpi = model.predict_wpi(m, y, r)
            price = model.get_price(m, y, r)
            change = round(((wpi - current_wpi) * 100) / current_wpi, 2) if current_wpi else 0

            month_dt = datetime(y, m, 1)
            month_label = month_dt.strftime('%b %Y')

            entry = {
                'month': month_label,
                'month_num': m,
                'year': y,
                'price': price,
                'wpi': round(wpi, 2),
                'change_percent': change
            }
            forecast.append(entry)

            if price > max_price['price']:
                max_price = {'price': price, 'month': month_label, 'change': change}
            if price < min_price['price']:
                min_price = {'price': price, 'month': month_label, 'change': change}

        return {
            'commodity': commodity.capitalize(),
            'current_price': current_price,
            'current_month': now.strftime('%b %Y'),
            'forecast': forecast,
            'best_month': max_price,
            'worst_month': min_price,
            'months_ahead': months,
            'unit': '₹/quintal'
        }

    def get_top_winners(self, count=5):
        """Get top N commodities with highest price increase"""
        now = datetime.now()
        current_month = now.month
        current_year = now.year
        current_rainfall = ANNUAL_RAINFALL[current_month - 1]
        prev_month = current_month - 1 if current_month > 1 else 12
        prev_rainfall = ANNUAL_RAINFALL[prev_month - 1]

        changes = []
        for key, model in self.models.items():
            current_predict = model.predict_wpi(current_month, current_year, current_rainfall)
            prev_predict = model.predict_wpi(prev_month, current_year, prev_rainfall)

            if prev_predict > 0:
                change_pct = ((current_predict - prev_predict) * 100) / prev_predict
            else:
                change_pct = 0

            current_price = model.get_price(current_month, current_year, current_rainfall)

            changes.append({
                'commodity': model.name,
                'price': current_price,
                'change_percent': round(change_pct, 2),
                'unit': '₹/quintal'
            })

        changes.sort(key=lambda x: x['change_percent'], reverse=True)
        return changes[:count]

    def get_top_losers(self, count=5):
        """Get top N commodities with highest price decrease"""
        now = datetime.now()
        current_month = now.month
        current_year = now.year
        current_rainfall = ANNUAL_RAINFALL[current_month - 1]
        prev_month = current_month - 1 if current_month > 1 else 12
        prev_rainfall = ANNUAL_RAINFALL[prev_month - 1]

        changes = []
        for key, model in self.models.items():
            current_predict = model.predict_wpi(current_month, current_year, current_rainfall)
            prev_predict = model.predict_wpi(prev_month, current_year, prev_rainfall)

            if prev_predict > 0:
                change_pct = ((current_predict - prev_predict) * 100) / prev_predict
            else:
                change_pct = 0

            current_price = model.get_price(current_month, current_year, current_rainfall)

            changes.append({
                'commodity': model.name,
                'price': current_price,
                'change_percent': round(change_pct, 2),
                'unit': '₹/quintal'
            })

        changes.sort(key=lambda x: x['change_percent'])
        return changes[:count]

    def get_six_months_forecast_all(self):
        """Get 6-month forecast for all commodities (month-wise best/worst)"""
        now = datetime.now()
        current_month = now.month
        current_year = now.year

        monthly_data = {i: [] for i in range(6)}

        for key, model in self.models.items():
            current_rainfall = ANNUAL_RAINFALL[current_month - 1]
            current_wpi = model.predict_wpi(current_month, current_year, current_rainfall)

            for i in range(6):
                if current_month + i + 1 <= 12:
                    m = current_month + i + 1
                    y = current_year
                else:
                    m = current_month + i + 1 - 12
                    y = current_year + 1

                r = ANNUAL_RAINFALL[m - 1]
                wpi = model.predict_wpi(m, y, r)
                price = model.get_price(m, y, r)
                change = round(((wpi - current_wpi) * 100) / current_wpi, 2) if current_wpi else 0

                month_dt = datetime(y, m, 1)
                month_label = month_dt.strftime('%b %Y')

                monthly_data[i].append({
                    'commodity': model.name,
                    'price': price,
                    'change_percent': change,
                    'month': month_label
                })

        result = []
        for i in range(6):
            data = sorted(monthly_data[i], key=lambda x: x['price'])
            if data:
                result.append({
                    'month': data[0]['month'],
                    'best': data[-1],
                    'worst': data[0]
                })

        return result

    def search_markets(self, query, limit=50):
        """Search APMC markets by state/district/market name"""
        if self.market_df is None:
            return {'success': False, 'error': 'Market dataset not loaded'}

        q = query.lower()
        mask = (
            self.market_df['State'].str.lower().str.contains(q, na=False) |
            self.market_df['District'].str.lower().str.contains(q, na=False) |
            self.market_df['Market'].str.lower().str.contains(q, na=False)
        )

        results = self.market_df[mask].head(limit)

        cols = ['State', 'District', 'Market', 'Commodity']
        if 'ModalPrice' in results.columns:
            cols.append('ModalPrice')
        if 'MinPrice' in results.columns:
            cols.append('MinPrice')
        if 'MaxPrice' in results.columns:
            cols.append('MaxPrice')
        if 'Variety' in results.columns:
            cols.append('Variety')
        if 'Arrival_Date' in results.columns:
            cols.append('Arrival_Date')

        data = results[cols].to_dict(orient='records')

        return {
            'success': True,
            'count': len(data),
            'data': data
        }

    def predict_market_price(self, features):
        """Predict market price using the RandomForest model"""
        try:
            model_path = os.path.join(MODELS_DIR, 'price_model.pkl')
            encoder_path = os.path.join(MODELS_DIR, 'encoders.pkl')

            if not os.path.exists(model_path) or not os.path.exists(encoder_path):
                return {'success': False, 'error': 'Market price model not found'}

            model = joblib.load(model_path)
            encoders = joblib.load(encoder_path)

            df = pd.DataFrame([features])

            # Apply label encoders
            for col, encoder in encoders.items():
                if col in df.columns:
                    try:
                        df[col] = encoder.transform(df[col].astype(str))
                    except ValueError:
                        # Unknown category - use the first class
                        df[col] = 0

            prediction = model.predict(df)[0]

            return {
                'success': True,
                'predicted_price': round(float(prediction), 2),
                'unit': '₹/quintal'
            }

        except Exception as e:
            logger.error(f"Market price prediction failed: {e}")
            return {'success': False, 'error': str(e)}


# Singleton instance
_predictor_instance = None

def get_predictor():
    """Get or create singleton predictor instance"""
    global _predictor_instance
    if _predictor_instance is None:
        _predictor_instance = CommodityPredictorService()
    return _predictor_instance
