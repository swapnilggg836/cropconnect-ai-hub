import os
import numpy as np
import tensorflow as tf
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing import image

# Disable TensorFlow logs
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"
tf.get_logger().setLevel("ERROR")

import warnings
warnings.filterwarnings("ignore")

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "..", "models")

MODEL_CONFIG = {
    "grapevine": {
        "file": "plant_disease_mobilenet.keras",
        "classes": [
            "Grapevine_Black_Rot",
            "Grapevine_ESCA",
            "Grapevine_Healthy",
            "Grapevine_Leaf_Blight"
        ]
    },
    "corn": {
        "file": "corn_disease_mobilenet.keras",
        "classes": [
            "Corn_Cercospora_leaf_spot Gray_leaf_spot",
            "Corn_Common_rust",
            "Corn_Northern_Leaf_Blight",
            "Corn_healthy"
        ]
    }
}

_loaded_models = {}

def get_model_and_classes(crop_name):
    crop_name = crop_name.lower()
    if crop_name not in MODEL_CONFIG:
        raise ValueError("Invalid crop")
    if crop_name not in _loaded_models:
        model_path = os.path.join(MODEL_DIR, MODEL_CONFIG[crop_name]["file"])
        _loaded_models[crop_name] = load_model(model_path, compile=False)
    return _loaded_models[crop_name], MODEL_CONFIG[crop_name]["classes"]

def predict_image(img_pil, crop_name):
    model, class_names = get_model_and_classes(crop_name)
    img = img_pil.resize((224, 224))
    x = image.img_to_array(img)
    x = np.expand_dims(x, axis=0) / 255.0
    preds = model.predict(x, verbose=0)[0]
    idx = np.argmax(preds)
    accuracy = round(float(preds[idx]) * 100, 2)
    return class_names[idx], accuracy
