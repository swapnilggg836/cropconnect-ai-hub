import os
import joblib
import pandas as pd
import numpy as np

MODEL_DIR = os.path.join(os.path.dirname(__file__), '..', 'models', 'price')

# Map crop names to model/encoder files (update as needed)
CROP_MODEL_MAP = {
    'wheat': {
        'model': 'price_model.pkl',
        'encoder': 'encoders.pkl',
        'source': 'crop-price-prediction'
    },
    # Add more crops and their model/encoder files here
}

def load_model_and_encoder(crop):
    crop = crop.lower()
    if crop not in CROP_MODEL_MAP:
        raise ValueError(f"No model for crop: {crop}")
    model_path = os.path.join(MODEL_DIR, CROP_MODEL_MAP[crop]['model'])
    encoder_path = os.path.join(MODEL_DIR, CROP_MODEL_MAP[crop]['encoder'])
    model = joblib.load(model_path)
    encoders = joblib.load(encoder_path)
    return model, encoders

def predict_price(crop, features: dict):
    model, encoders = load_model_and_encoder(crop)
    # Prepare input features as DataFrame
    df = pd.DataFrame([features])
    # Apply encoders if needed
    for col, encoder in encoders.items():
        if col in df:
            df[col] = encoder.transform(df[col])
    # Predict
    pred = model.predict(df)[0]
    return float(pred)
