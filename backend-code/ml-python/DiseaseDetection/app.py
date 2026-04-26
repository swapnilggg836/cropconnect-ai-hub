import os
import subprocess
from flask import Flask, render_template, request

app = Flask(__name__)
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.route("/", methods=["GET", "POST"])
def index():
    prediction = None

    if request.method == "POST":
        file = request.files["leaf_image"]
        crop_name = request.form["crop_name"]

        if file:
            filepath = os.path.join(UPLOAD_FOLDER, file.filename)
            file.save(filepath)

            cmd = f'python predict.py "{filepath}" "{crop_name}"'
            output = subprocess.getoutput(cmd)

            parts = output.split(",")
            if len(parts) >= 3:
                prediction = {
                    "disease": parts[0],
                    "accuracy": parts[1],
                    "explanation": parts[2],
                    "image": filepath
                }

    return render_template("index.html", prediction=prediction)

if __name__ == "__main__":
    app.run(debug=True)
