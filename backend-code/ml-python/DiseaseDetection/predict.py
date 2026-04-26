import sys
import os
import numpy as np

# 🔥 Disable ALL TensorFlow logs BEFORE importing TF
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"

import tensorflow as tf
tf.get_logger().setLevel("ERROR")

from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing import image

# Prevent warnings
import warnings
warnings.filterwarnings("ignore")

if len(sys.argv) < 3:
    print("Prediction failed,0,Invalid input")
    sys.exit()

img_path = sys.argv[1]
crop_name = sys.argv[2].lower()

BASE_DIR = os.path.dirname(__file__)
MODEL_DIR = os.path.join(BASE_DIR, "models")

if crop_name == "grapevine":
    MODEL_PATH = os.path.join(MODEL_DIR, "plant_disease_mobilenet.keras")
    CLASS_NAMES = [
        "Grapevine_Black_Rot",
        "Grapevine_ESCA",
        "Grapevine_Healthy",
        "Grapevine_Leaf_Blight"
    ]

elif crop_name == "corn":
    MODEL_PATH = os.path.join(MODEL_DIR, "corn_disease_mobilenet.keras")
    CLASS_NAMES = [
        "Corn_Cercospora_leaf_spot Gray_leaf_spot",
        "Corn_Common_rust",
        "Corn_Northern_Leaf_Blight",
        "Corn_healthy"
    ]

else:
    print("Prediction failed,0,Invalid crop")
    sys.exit()

try:
    model = load_model(MODEL_PATH, compile=False)

    img = image.load_img(img_path, target_size=(224,224))
    x = image.img_to_array(img)
    x = np.expand_dims(x, axis=0) / 255.0

    preds = model.predict(x, verbose=0)[0]
    idx = np.argmax(preds)
    accuracy = round(float(preds[idx]) * 100, 2)

    print(f"{CLASS_NAMES[idx]},{accuracy},Prediction successful")

except:
    print("Prediction failed,0,Model error")
