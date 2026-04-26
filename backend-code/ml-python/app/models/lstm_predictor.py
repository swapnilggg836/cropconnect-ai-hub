"""
LSTM Price Prediction Model
Standalone LSTM model for agricultural commodity price forecasting
"""

import os
import numpy as np
import logging
from datetime import datetime, timedelta
from typing import List, Tuple, Dict
import json

logger = logging.getLogger(__name__)

try:
    import tensorflow as tf
    from tensorflow import keras
    from tensorflow.keras.models import Sequential
    from tensorflow.keras.layers import LSTM, Dense, Dropout
    from tensorflow.keras.optimizers import Adam
    TENSORFLOW_AVAILABLE = True
except ImportError:
    TENSORFLOW_AVAILABLE = False
    logger.warning("TensorFlow not available. Using fallback prediction method.")

try:
    from sklearn.preprocessing import MinMaxScaler
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False
    logger.warning("Scikit-learn not available. Using fallback preprocessing.")


class LSTMPricePredictor:
    """LSTM-based price prediction model for commodities"""
    
    def __init__(self, lookback: int = 30, epochs: int = 50):
        """
        Initialize LSTM model
        
        Args:
            lookback: Number of days to use for prediction
            epochs: Number of training epochs
        """
        self.lookback = lookback
        self.epochs = epochs
        self.model = None
        self.scaler = None
        self.is_trained = False
        
    def prepare_data(self, prices: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        """
        Prepare data for LSTM model
        
        Args:
            prices: Array of historical prices
        
        Returns:
            X_data, y_data for training
        """
        try:
            if SKLEARN_AVAILABLE:
                self.scaler = MinMaxScaler(feature_range=(0, 1))
                scaled_data = self.scaler.fit_transform(prices.reshape(-1, 1))
            else:
                # Fallback: manual normalization
                min_price = np.min(prices)
                max_price = np.max(prices)
                scaled_data = (prices - min_price) / (max_price - min_price)
                self.scaler = {'min': min_price, 'max': max_price}
                scaled_data = scaled_data.reshape(-1, 1)
            
            X_data, y_data = [], []
            
            for i in range(len(scaled_data) - self.lookback):
                X_data.append(scaled_data[i:i + self.lookback])
                y_data.append(scaled_data[i + self.lookback])
            
            return np.array(X_data), np.array(y_data)
        
        except Exception as e:
            logger.error(f"Error preparing data: {e}")
            raise
    
    def build_model(self, input_shape: Tuple[int, int]) -> None:
        """Build LSTM model architecture"""
        try:
            if not TENSORFLOW_AVAILABLE:
                logger.warning("TensorFlow not available. Model not built.")
                return
            
            self.model = Sequential([
                LSTM(units=50, return_sequences=True, input_shape=input_shape),
                Dropout(0.2),
                LSTM(units=50, return_sequences=True),
                Dropout(0.2),
                LSTM(units=50),
                Dropout(0.2),
                Dense(units=25, activation='relu'),
                Dense(units=1)
            ])
            
            self.model.compile(optimizer=Adam(learning_rate=0.001), loss='mean_squared_error')
            logger.info("LSTM model built successfully")
        
        except Exception as e:
            logger.error(f"Error building model: {e}")
    
    def train(self, prices: np.ndarray, validation_split: float = 0.2) -> Dict:
        """
        Train LSTM model
        
        Args:
            prices: Historical price data
            validation_split: Validation split ratio
        
        Returns:
            Training history
        """
        try:
            if len(prices) < self.lookback + 10:
                logger.warning("Insufficient data for training")
                self.is_trained = False
                return {'error': 'Insufficient data'}
            
            if not TENSORFLOW_AVAILABLE:
                self.is_trained = False
                logger.warning("TensorFlow not available. Using fallback model.")
                return {'error': 'TensorFlow not available'}
            
            X_train, y_train = self.prepare_data(prices)
            
            self.build_model((X_train.shape[1], X_train.shape[2]))
            
            history = self.model.fit(
                X_train, y_train,
                epochs=self.epochs,
                batch_size=32,
                validation_split=validation_split,
                verbose=0
            )
            
            self.is_trained = True
            logger.info("Model trained successfully")
            
            return {
                'success': True,
                'epochs': self.epochs,
                'final_loss': float(history.history['loss'][-1])
            }
        
        except Exception as e:
            logger.error(f"Error training model: {e}")
            return {'error': str(e)}
    
    def predict(self, prices: np.ndarray, days_ahead: int = 7) -> List[Dict]:
        """
        Predict future prices
        
        Args:
            prices: Historical price data
            days_ahead: Number of days to predict
        
        Returns:
            List of predictions with confidence scores
        """
        try:
            if len(prices) < self.lookback:
                return self._fallback_predict(prices, days_ahead)
            
            # Prepare data
            if SKLEARN_AVAILABLE and self.scaler:
                scaled_prices = self.scaler.transform(prices.reshape(-1, 1))
            elif isinstance(self.scaler, dict):
                scaled_prices = (prices - self.scaler['min']) / (self.scaler['max'] - self.scaler['min'])
                scaled_prices = scaled_prices.reshape(-1, 1)
            else:
                return self._fallback_predict(prices, days_ahead)
            
            # Get last lookback prices
            last_sequence = scaled_prices[-self.lookback:].reshape(1, self.lookback, 1)
            
            predictions = []
            current_sequence = last_sequence.copy()
            
            for day in range(days_ahead):
                if TENSORFLOW_AVAILABLE and self.model:
                    next_pred = self.model.predict(current_sequence, verbose=0)
                else:
                    next_pred = np.array([[current_sequence[0, -1, 0]]])
                
                predictions.append(next_pred[0, 0])
                
                # Slide window
                current_sequence = np.append(current_sequence[0, 1:, :], next_pred).reshape(1, self.lookback, 1)
            
            # Inverse transform
            if SKLEARN_AVAILABLE and self.scaler:
                predicted_prices = self.scaler.inverse_transform(np.array(predictions).reshape(-1, 1))
            elif isinstance(self.scaler, dict):
                predicted_prices = predictions * (self.scaler['max'] - self.scaler['min']) + self.scaler['min']
            else:
                predicted_prices = predictions
            
            # Calculate volatility for confidence
            volatility = np.std(prices) / np.mean(prices) if np.mean(prices) > 0 else 0.1
            
            result = []
            for day, price in enumerate(predicted_prices, 1):
                confidence = max(0.6, 1.0 - (day * (volatility / 10)))
                result.append({
                    'day': day,
                    'predicted_price': float(round(price[0], 2)),
                    'confidence': float(round(max(0.5, min(1.0, confidence)), 3))
                })
            
            return result
        
        except Exception as e:
            logger.error(f"Error predicting: {e}")
            return self._fallback_predict(prices, days_ahead)
    
    def _fallback_predict(self, prices: np.ndarray, days_ahead: int = 7) -> List[Dict]:
        """
        Fallback prediction using exponential smoothing and trend
        
        Args:
            prices: Historical price data
            days_ahead: Number of days to predict
        
        Returns:
            Prediction list
        """
        if len(prices) < 2:
            return []
        
        # Simple trend calculation
        recent_prices = prices[-30:] if len(prices) >= 30 else prices
        trend = (recent_prices[-1] - recent_prices[0]) / len(recent_prices)
        
        # Exponential smoothing
        last_price = float(prices[-1])
        predictions = []
        volatility = np.std(prices) / np.mean(prices) if np.mean(prices) > 0 else 0.1
        
        for day in range(1, days_ahead + 1):
            predicted_price = last_price + (trend * day)
            confidence = max(0.6, 1.0 - (day * (volatility / 10)))
            
            predictions.append({
                'day': day,
                'predicted_price': float(round(predicted_price, 2)),
                'confidence': float(round(max(0.5, min(1.0, confidence)), 3))
            })
        
        return predictions
    
    def save_model(self, filepath: str) -> bool:
        """Save trained model"""
        try:
            if not TENSORFLOW_AVAILABLE or not self.model:
                logger.warning("Cannot save model without TensorFlow")
                return False
            
            self.model.save(filepath)
            logger.info(f"Model saved to {filepath}")
            return True
        
        except Exception as e:
            logger.error(f"Error saving model: {e}")
            return False
    
    def load_model(self, filepath: str) -> bool:
        """Load trained model"""
        try:
            if not TENSORFLOW_AVAILABLE:
                logger.warning("Cannot load model without TensorFlow")
                return False
            
            if os.path.exists(filepath):
                self.model = keras.models.load_model(filepath)
                self.is_trained = True
                logger.info(f"Model loaded from {filepath}")
                return True
            else:
                logger.warning(f"Model file not found: {filepath}")
                return False
        
        except Exception as e:
            logger.error(f"Error loading model: {e}")
            return False
