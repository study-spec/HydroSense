
export type WaterCategory =
  | "Air Bersih"
  | "Air Agak Keruh"
  | "Air Kotor";

export type WaterPrediction = {
  category: WaterCategory;
  confidence: number;
};

// true  = simulasi AI, tanpa backend
// false = menggunakan API backend sungguhan

export const USE_MOCK_AI = true;

// Ganti kategori ini untuk mencoba hasil berbeda
const MOCK_RESULT: WaterPrediction = {
  category: "Air Bersih",
  confidence: 94.2,
};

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

  // MODE SIMULASI AI
  if (USE_MOCK_AI) {
    await new Promise((resolve) =>
      setTimeout(resolve, 2000)
    );

    return MOCK_RESULT;
  }

  const API_URL = "http://ALAMAT-IP-KOMPUTER:8000";

  const formData = new FormData();

  formData.append(
    "file",
    {
      uri: imageUri,
      name: "water-sample.jpg",
      type: "image/jpeg",
    } as any
  );

  const response = await fetch(`${API_URL}/predict`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(
      `Gagal menganalisis gambar. Status: ${response.status}`
    );
  }

  const data = await response.json();

  // Mengubah label model menjadi kategori aplikasi
  const category = CATEGORY_MAP[String(data.category)];

  if (!category) {
    throw new Error(
      `Kategori hasil AI tidak dikenali: ${data.category}`
    );
  }

  // Confidence dari backend diasumsikan 0 sampai 1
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
}
