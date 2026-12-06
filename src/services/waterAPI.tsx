
import { Platform } from "react-native";

export type WaterCategory =
  | "Air Bersih"
  | "Air Agak Keruh"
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
  air_agak_keruh: "Air Agak Keruh",
  air_kotor: "Air Kotor",
  "Air Bersih": "Air Bersih",
  "Air Agak Keruh": "Air Agak Keruh",
  "Air Kotor": "Air Kotor",
};

export async function analyzeWater(
  imageUri: string
): Promise<WaterPrediction> {
  if (!imageUri) {
    throw new Error("Gambar belum dipilih.");
  }

  const formData = new FormData();

  try {
    const cleanUri = imageUri.split("?")[0];
    const extension = cleanUri.split(".").pop()?.toLowerCase();

    const mimeType =
      extension === "png"
        ? "image/png"
        : extension === "webp"
        ? "image/webp"
        : "image/jpeg";

    const fileName = `water-sample.${extension || "jpg"}`;

    if (Platform.OS === "web") {
      // Khusus browser: ubah gambar menjadi Blob
      const imageResponse = await fetch(imageUri);

      if (!imageResponse.ok) {
        throw new Error("Gagal membaca gambar dari browser.");
      }

      const imageBlob = await imageResponse.blob();

      if (imageBlob.size === 0) {
        throw new Error("File gambar kosong.");
      }

      formData.append("file", imageBlob, fileName);
    } else {
      // Khusus Android dan iOS
      formData.append(
        "file",
        {
          uri: imageUri,
          name: fileName,
          type: mimeType,
        } as any
      );
    }

    console.log("Platform:", Platform.OS);
    console.log("Mengirim gambar ke HydroSense API...");

    const response = await fetch(`${API_URL}/predict`, {
      method: "POST",
      body: formData,
    });

    const data = await response.json();

    console.log("Respons HydroSense:", data);

    if (!response.ok) {
      throw new Error(
        data.detail?.message ||
          data.message ||
          `Gagal menganalisis gambar. Status: ${response.status}`
      );
    }

    if (!data.success) {
      throw new Error(
        data.message || "AI gagal menganalisis gambar."
      );
    }

    const category = CATEGORY_MAP[String(data.category)];

    if (!category) {
      throw new Error(
        `Kategori tidak dikenali: ${data.category}`
      );
    }

    const confidence = Number(data.confidence);

    if (
      !Number.isFinite(confidence) ||
      confidence < 0 ||
      confidence > 1
    ) {
      throw new Error("Nilai confidence tidak valid.");
    }

    return {
      category,
      confidence: confidence * 100,
    };
  } catch (error) {
    console.error("Water API Error:", error);

    if (error instanceof TypeError) {
      throw new Error(
        "Tidak dapat terhubung ke server HydroSense. Periksa koneksi dan alamat IP komputer."
      );
    }

    throw error;
  }
}
