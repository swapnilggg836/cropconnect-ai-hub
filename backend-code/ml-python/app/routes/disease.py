from flask import Blueprint, request, jsonify
from PIL import Image
from app.services.disease_predictor import predict_image
from app.services.disease_info import get_disease_info

disease_bp = Blueprint('disease', __name__)

@disease_bp.route('/detect', methods=['POST'])
def detect_disease():
    try:
        crop_name = request.form.get('crop_name', 'corn').lower()
        if 'image' not in request.files:
            return jsonify({'success': False, 'message': 'No image provided'}), 400
        file = request.files['image']
        img = Image.open(file.stream)
        disease, accuracy = predict_image(img, crop_name)
        
        # Get detailed disease info
        info = get_disease_info(disease)
        
        response = {
            "success": True,
            "disease": disease,
            "confidence": accuracy / 100.0,
            "accuracy": f"{accuracy}%",
            "message": "Prediction successful"
        }
        
        # Merge info into response
        if info:
            response.update(info)
            
        return jsonify(response)
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500