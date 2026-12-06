from pathlib import Path
from io import BytesIO
import numpy as np
import tensorflow as tf
from PIL import Image
from fastapi import FastAPI, UploadFile, File, HTTPException

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "models" / "best_resnet50v2.keras"

IMAGE_SIZE = (224, 224)
CLASS_NAMES = [
    "air_agak_keruh",
    "air_bersih",
    "air_kotor",
]

CATEGORY_LABELS = {
    "air_agak_keruh": "Air Agak Keruh",
    "air_bersih": "Air Bersih",
    "air_kotor": "Air Kotor",
}

print("Memuat model ResNet50V2...")

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Model tidak ditemukan: {MODEL_PATH}"
    )

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

print("Model ResNet50V2 berhasil dimuat!")

app = FastAPI(
    title="HydroSense AI Service",
    description="API klasifikasi kondisi visual air menggunakan ResNet50V2",
    version="1.0.0"
)

@app.get("/")
def home():
    return {
        "message": "HydroSense AI Service is running",
        "model": "ResNet50V2"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "model": "ResNet50V2",
        "model_loaded": model is not None
    }

def preprocess_image(image_bytes: bytes):

    try:
        image = Image.open(
            BytesIO(image_bytes)
        ).convert("RGB")

        image = image.resize(
            IMAGE_SIZE,
            Image.Resampling.BILINEAR
        )

        image_array = np.array(
            image,
            dtype=np.float32
        )

        image_array = np.expand_dims(
            image_array,
            axis=0
        )

        return image_array

    except Exception as error:
        raise ValueError(
            f"Gagal memproses gambar: {str(error)}"
        )


@app.post("/predict")
async def predict(file: UploadFile = File(...)):

    allowed_types = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp"
    ]

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Format gambar tidak didukung."
        )

    try:
        image_bytes = await file.read()

        if not image_bytes:
            raise HTTPException(
                status_code=400,
                detail="File gambar kosong."
            )

        image_array = preprocess_image(image_bytes)

        predictions = model.predict(
            image_array,
            verbose=0
        )

        probabilities = predictions[0]

        predicted_index = int(
            np.argmax(probabilities)
        )

        predicted_category = CLASS_NAMES[
            predicted_index
        ]

        confidence = float(
            probabilities[predicted_index]
        )

        probability_results = {
            class_name: float(probability)
            for class_name, probability
            in zip(CLASS_NAMES, probabilities)
        }

        return {
            "success": True,
            "model": "ResNet50V2",
            "category": predicted_category,
            "category_label": CATEGORY_LABELS[
                predicted_category
            ],
            "confidence": confidence,
            "probabilities": probability_results
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Terjadi kesalahan saat prediksi: {str(error)}"
        )

    finally:
        await file.close()
