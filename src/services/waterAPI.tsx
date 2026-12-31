import { Platform } from "react-native";
import { Asset } from "expo-asset";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { loadTensorflowModel, type TensorflowModel } from "react-native-fast-tflite";
import * as jpeg from "jpeg-js";

export type WaterCategory =
  | "Air Bersih"
  | "Air Agak Kotor"
  | "Air Kotor";

export type WaterPrediction = {
  category: WaterCategory;
  confidence: number;
  probabilities: Record<WaterCategory, number>;
};

const INPUT_SIZE = 224;
const MIN_WATER_CONFIDENCE = 0.45;

// Urutan kelas harus sama persis dengan training EfficientNetB0:
// ["air_agak_keruh", "air_bersih", "air_kotor"]
const CLASS_CATEGORIES: WaterCategory[] = [
  "Air Agak Kotor",
  "Air Bersih",
  "Air Kotor",
];

let modelPromise: Promise<TensorflowModel> | null = null;

async function getWaterModel(): Promise<TensorflowModel> {
  if (!modelPromise) {
    modelPromise = (async () => {
      const asset = Asset.fromModule(
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        require("../../assets/models/best_efficientnetb0.tflite")
      );
      await asset.downloadAsync();
      const modelUri = asset.localUri || asset.uri;
      if (!modelUri) {
        throw new Error("File model TFLite tidak ditemukan di perangkat.");
      }
      return loadTensorflowModel({ url: modelUri }, []);
    })().catch((err) => {
      modelPromise = null;
      throw err;
    });
  }
  return modelPromise;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = globalThis.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Mengubah gambar menjadi tensor Float32 [1, 224, 224, 3] dengan rentang nilai 0..255
 * (preprocessing EfficientNetB0 sudah tertanam di dalam model TFLite).
 */
async function imageUriToFloat32Tensor(imageUri: string): Promise<Float32Array> {
  const context = ImageManipulator.manipulate(imageUri);
  context.resize({ width: INPUT_SIZE, height: INPUT_SIZE });
  const imageRef = await context.renderAsync();
  const resized = await imageRef.saveAsync({
    format: SaveFormat.JPEG,
    compress: 1,
    base64: true,
  });

  if (!resized.base64) {
    throw new Error("Gagal mengonversi gambar ke base64.");
  }

  const jpegBytes = base64ToUint8Array(resized.base64);
  const decoded = jpeg.decode(jpegBytes, { useTArray: true });

  const pixelCount = INPUT_SIZE * INPUT_SIZE;
  const rgbFloat = new Float32Array(pixelCount * 3);
  const rgba = decoded.data;

  for (let i = 0; i < pixelCount; i++) {
    const srcIdx = i * 4;
    const dstIdx = i * 3;
    rgbFloat[dstIdx] = rgba[srcIdx];
    rgbFloat[dstIdx + 1] = rgba[srcIdx + 1];
    rgbFloat[dstIdx + 2] = rgba[srcIdx + 2];
  }

  return rgbFloat;
}

// ========================================
// ANALISIS GAMBAR OFFLINE (ON-DEVICE TFLITE)
// ========================================

export async function analyzeWater(
  imageUri: string
): Promise<WaterPrediction> {
  if (!imageUri) {
    throw new Error("Gambar belum dipilih.");
  }

  if (Platform.OS === "web") {
    throw new Error(
      "Inferensi offline TFLite hanya tersedia di aplikasi Android/iOS."
    );
  }

  try {
    console.log("Memuat model TFLite offline...");
    const [model, inputTensor] = await Promise.all([
      getWaterModel(),
      imageUriToFloat32Tensor(imageUri),
    ]);

    console.log("Menjalankan prediksi offline EfficientNetB0...");
    const outputs = await model.run([inputTensor.buffer as ArrayBuffer]);
    const probabilities = new Float32Array(outputs[0]);

    let bestIdx = 0;
    let bestConfidence = probabilities[0] ?? 0;
    for (let i = 1; i < probabilities.length; i++) {
      if (probabilities[i] > bestConfidence) {
        bestConfidence = probabilities[i];
        bestIdx = i;
      }
    }

    const category = CLASS_CATEGORIES[bestIdx];
    if (!category) {
      throw new Error("Kategori hasil analisis tidak dikenali.");
    }

    if (!Number.isFinite(bestConfidence) || bestConfidence < 0 || bestConfidence > 1) {
      throw new Error("Nilai confidence tidak valid.");
    }

    if (bestConfidence < MIN_WATER_CONFIDENCE) {
      throw new Error(
        "Gambar belum cukup dikenali sebagai sampel air (confidence di bawah 45%)."
      );
    }

    const probabilitiesMap: Record<WaterCategory, number> = {
      "Air Bersih": Number(((probabilities[1] ?? 0) * 100).toFixed(2)),
      "Air Agak Kotor": Number(((probabilities[0] ?? 0) * 100).toFixed(2)),
      "Air Kotor": Number(((probabilities[2] ?? 0) * 100).toFixed(2)),
    };

    const prediction: WaterPrediction = {
      category,
      confidence: bestConfidence * 100,
      probabilities: probabilitiesMap,
    };

    console.log("Hasil prediksi offline:", prediction);
    return prediction;
  } catch (error) {
    console.error("Water Offline TFLite Error:", error);
    throw error;
  }
}
