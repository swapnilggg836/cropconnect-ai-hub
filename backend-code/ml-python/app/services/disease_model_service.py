"""
Disease Detection Model Service
Loads and uses pre-trained TensorFlow models for crop disease detection
Supports: Corn, Grapevine, and general plant diseases
"""

import os
import logging
import numpy as np
from PIL import Image
from io import BytesIO
import base64
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing import image as tf_image

logger = logging.getLogger(__name__)


class DiseaseModelService:
    """Service for loading and using trained disease detection models"""
    
    # Disease class names for each crop model
    DISEASE_CLASSES = {
        'corn': [
            'Corn_Cercospora_leaf_spot_Gray_leaf_spot',
            'Corn_Common_rust',
            'Corn_Northern_Leaf_Blight',
            'Corn_healthy'
        ],
        'grapevine': [
            'Grapevine_Black_Rot',
            'Grapevine_ESCA',
            'Grapevine_Healthy',
            'Grapevine_Leaf_Blight'
        ]
    }
    
    def __init__(self):
        """Initialize disease model service"""
        self.models = {}
        self.model_dir = os.path.join(os.path.dirname(__file__), '..', 'models')
        self.load_models()
    
    def load_models(self):
        """Load all pre-trained disease detection models"""
        try:
            # Load Corn Disease Model
            corn_model_path = os.path.join(self.model_dir, 'corn_disease_mobilenet.keras')
            if os.path.exists(corn_model_path):
                self.models['corn'] = load_model(corn_model_path)
                logger.info(f"✅ Corn disease model loaded: {corn_model_path}")
            else:
                logger.warning(f"⚠️ Corn model not found: {corn_model_path}")
            
            # Load Plant/Grapevine Disease Model
            plant_model_path = os.path.join(self.model_dir, 'plant_disease_mobilenet.keras')
            if os.path.exists(plant_model_path):
                self.models['grapevine'] = load_model(plant_model_path)
                logger.info(f"✅ Plant disease model loaded: {plant_model_path}")
            else:
                logger.warning(f"⚠️ Plant model not found: {plant_model_path}")
                
        except Exception as e:
            logger.error(f"❌ Failed to load models: {e}")
    
    def predict_from_image(self, image_data, crop_type='corn'):
        """
        Predict disease from image
        
        Args:
            image_data: PIL Image object or file path
            crop_type: 'corn' or 'grapevine'
        
        Returns:
            Dictionary with prediction results
        """
        try:
            # Get the appropriate model
            model = self.models.get(crop_type.lower())
            if not model:
                return {
                    'success': False,
                    'error': f'Model not available for crop type: {crop_type}'
                }
            
            # Process image
            img_array = self._preprocess_image(image_data, crop_type)
            
            if img_array is None:
                return {
                    'success': False,
                    'error': 'Failed to process image'
                }
            
            # Make prediction
            predictions = model.predict(img_array, verbose=0)
            predicted_class_idx = np.argmax(predictions[0])
            confidence = float(predictions[0][predicted_class_idx])
            
            class_names = self.DISEASE_CLASSES.get(crop_type.lower(), [])
            predicted_disease = class_names[predicted_class_idx] if predicted_class_idx < len(class_names) else 'Unknown'
            
            # Determine if healthy or diseased
            is_healthy = 'healthy' in predicted_disease.lower()
            
            return {
                'success': True,
                'cropType': crop_type,
                'disease': predicted_disease,
                'confidence': round(confidence * 100, 2),
                'isHealthy': is_healthy,
                'allPredictions': [
                    {
                        'disease': class_names[i] if i < len(class_names) else f'Class {i}',
                        'confidence': round(float(predictions[0][i]) * 100, 2)
                    }
                    for i in range(len(predictions[0]))
                ]
            }
            
        except Exception as e:
            logger.error(f"Prediction error: {e}")
            return {
                'success': False,
                'error': str(e)
            }
    
    def _preprocess_image(self, image_data, crop_type='corn'):
        """
        Preprocess image for model prediction
        
        Args:
            image_data: PIL Image, file path, or base64 string
            crop_type: crop type (for model-specific preprocessing)
        
        Returns:
            Numpy array ready for model prediction
        """
        try:
            # Handle different input types
            if isinstance(image_data, str):
                # File path
                if image_data.startswith('data:image'):
                    # Base64 encoded
                    base64_str = image_data.split(',')[1]
                    img = Image.open(BytesIO(base64.b64decode(base64_str)))
                else:
                    # File path
                    img = Image.open(image_data)
            elif isinstance(image_data, Image.Image):
                img = image_data
            else:
                # Assume it's a file-like object
                img = Image.open(image_data)
            
            # Convert to RGB
            if img.mode != 'RGB':
                img = img.convert('RGB')
            
            # Resize to model input size (224x224 for MobileNet)
            img = img.resize((224, 224))
            
            # Convert to numpy array and normalize
            img_array = np.array(img, dtype=np.float32)
            img_array = img_array / 255.0  # Normalize to [0, 1]
            
            # Add batch dimension
            img_array = np.expand_dims(img_array, axis=0)
            
            return img_array
            
        except Exception as e:
            logger.error(f"Image preprocessing error: {e}")
            return None
    
    def get_available_crops(self):
        """Get list of crops with available models"""
        return list(self.models.keys())
    
    def get_disease_classes(self, crop_type='corn'):
        """Get disease classes for a crop type"""
        return self.DISEASE_CLASSES.get(crop_type.lower(), [])
    
    def get_models_info(self):
        """Get information about loaded models"""
        info = {}
        for crop_type, model in self.models.items():
            if model:
                info[crop_type] = {
                    'loaded': True,
                    'input_shape': model.input_shape,
                    'output_shape': model.output_shape,
                    'classes': self.DISEASE_CLASSES.get(crop_type, [])
                }
            else:
                info[crop_type] = {'loaded': False}
        
        return info
