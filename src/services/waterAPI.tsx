
import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";

export type WaterCategory =
  | "Air Bersih"
  | "Air Agak Kotor"
  | "Air Kotor";

export type WaterPrediction = {
  category: WaterCategory;
  confidence: number;
};

export const USE_MOCK_AI = false;

// IP komputer yang menjalankan Node.js
const API_URL = "http://192.168.1.10:3000";

const CATEGORY_MAP: Record<string, WaterCategory> = {
  air_bersih: "Air Bersih",
  air_agak_keruh: "Air Agak Kotor",
  air_kotor: "Air Kotor",
  "Air Bersih": "Air Bersih",
  "Air Agak Kotor": "Air Agak Kotor",
  "Air Agak Keruh": "Air Agak Kotor",
  "Air Kotor": "Air Kotor",
};

const MIN_WATER_CONFIDENCE = 0.7;

// ========================================
// MENENTUKAN FORMAT GAMBAR
// ========================================

function getImageInfo(imageUri: string) {
  const cleanUri = imageUri.split("?")[0];

  const extension =
    cleanUri.split(".").pop()?.toLowerCase() || "jpg";

  const mimeType =
    extension === "png"
      ? "image/png"
      : extension === "webp"
      ? "image/webp"
      : "image/jpeg";

  return {
    fileName: `water-sample.${extension}`,
    mimeType,
  };
}

// ========================================
// MEMPROSES RESPONS API
// ========================================

function parseResponse(body: string, status: number) {
  let data: any;

  try {
    data = JSON.parse(body);
  } catch {
    throw new Error(
      "Server memberikan respons yang tidak dapat diproses."
    );
  }

  if (status < 200 || status >= 300) {
    throw new Error(
      data.detail?.message ||
        data.detail ||
        data.message ||
        `Server mengalami kendala (${status}).`
    );
  }

  if (!data.success) {
    throw new Error(
      data.message || "AI gagal menganalisis gambar."
    );
  }

  const category = CATEGORY_MAP[String(data.category)];

  if (!category) {
    throw new Error("Kategori hasil analisis tidak dikenali.");
  }

  const confidence = Number(data.confidence);

  if (
    !Number.isFinite(confidence) ||
    confidence < 0 ||
    confidence > 1
  ) {
    throw new Error("Nilai confidence tidak valid.");
  }

  if (confidence < MIN_WATER_CONFIDENCE) {
    throw new Error(
      "Gambar belum cukup dikenali sebagai sampel air (confidence di bawah 70%)."
    );
  }

  return {
    category,
    confidence: confidence * 100,
  } as WaterPrediction;
}

// ========================================
// ANALISIS GAMBAR
// ========================================

export async function analyzeWater(
  imageUri: string
): Promise<WaterPrediction> {
  if (!imageUri) {
    throw new Error("Gambar belum dipilih.");
  }

  try {
    const { fileName, mimeType } = getImageInfo(imageUri);

    console.log("Platform:", Platform.OS);
    console.log("Mengirim gambar ke HydroSense API...");

    let responseStatus: number;
    let responseBody: string;

    // ====================================
    // WEB / PC
    // ====================================

    if (Platform.OS === "web") {
      const formData = new FormData();

      const imageResponse = await fetch(imageUri);

      if (!imageResponse.ok) {
        throw new Error("Gagal membaca gambar.");
      }

      const imageBlob = await imageResponse.blob();

      if (imageBlob.size === 0) {
        throw new Error("File gambar kosong.");
      }

      formData.append("file", imageBlob, fileName);

      const response = await fetch(`${API_URL}/predict`, {
        method: "POST",
        body: formData,
      });

      responseStatus = response.status;
      responseBody = await response.text();
    }

    // ====================================
    // ANDROID / IOS
    // ====================================

    else {
      const response = await FileSystem.uploadAsync(
        `${API_URL}/predict`,
        imageUri,
        {
          fieldName: "file",
          httpMethod: "POST",
          uploadType: FileSystem.FileSystemUploadType.MULTIPART,
          mimeType,
          headers: {
            Accept: "application/json",
          },
        }
      );

      responseStatus = response.status;
      responseBody = response.body;
    }

    console.log("API Status:", responseStatus);

    const prediction = parseResponse(
      responseBody,
      responseStatus
    );

    console.log("Hasil prediksi:", prediction);

    return prediction;
  } catch (error) {
    console.error("Water API Error:", error);

    if (error instanceof TypeError) {
      throw new Error(
        "Tidak dapat terhubung ke server HydroSense. Periksa koneksi internet."
      );
    }

    throw error;
  }
}
