
import { useLocalSearchParams, router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import AquaHologram from "../components/AquaHologram";

import { getLatestScanImageUri } from "../services/scanSession";

const WATER_CATEGORIES = {
  "Air Bersih": {
    color: "#20CFFF",
    message:
      "Halo! Aku AQUA. Sampel air ini teridentifikasi sebagai Air Bersih berdasarkan tampilan visualnya. Namun, tetap lakukan pengujian lanjutan untuk memastikan kualitas air, ya!",
    description:
      "Air terlihat jernih dengan sedikit partikel yang tampak secara visual.",
    recommendation:
      "Lakukan pemeriksaan kualitas lanjutan untuk memastikan kondisi air sebelum digunakan.",
  },

  "Air Agak Kotor": {
    color: "#CBD5E1",
    message:
      "Halo! Aku AQUA. Sampel air ini teridentifikasi sebagai Air Agak Kotor. Hmm, terlihat ada sedikit kekeruhan atau partikel yang memengaruhi tampilannya.",
    description:
      "Air menunjukkan tampilan agak keruh yang dapat berkaitan dengan partikel tersuspensi.",
    recommendation:
      "Periksa sumber air dan lakukan pengujian kualitas lebih lanjut sebelum digunakan.",
  },

  "Air Kotor": {
    color: "#D99A55",
    message:
      "Halo! Aku AQUA. Sampel air ini teridentifikasi sebagai Air Kotor. Tampilan air menunjukkan kondisi yang lebih keruh atau memiliki perubahan warna.",
    description:
      "Air menunjukkan tampilan keruh atau perubahan warna berdasarkan karakteristik visual dataset.",
    recommendation:
      "Hindari menggunakan air hanya berdasarkan penilaian visual ini. Lakukan pengujian kualitas lebih lanjut.",
  },
} as const;

type WaterCategory = keyof typeof WATER_CATEGORIES;

function getParamValue(
  value: string | string[] | undefined
): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }

  return value ?? "";
}

export default function AnalysisScreen() {
  const [showAqua, setShowAqua] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(
    () => getLatestScanImageUri()
  );
  const [imageError, setImageError] = useState(false);

  const params = useLocalSearchParams<{
    category?: string | string[];
    confidence?: string | string[];
    probabilities?: string | string[];
    imageUri?: string | string[];
  }>();

  const imageUriParam = getParamValue(params.imageUri);

  // Ambil ulang foto ketika halaman Analisis aktif
  useFocusEffect(
    useCallback(() => {
      const savedImage = imageUriParam || getLatestScanImageUri();

      console.log("FOTO DARI SCAN SESSION:", savedImage);

      setSelectedImage(savedImage);
      setImageError(false);
    }, [imageUriParam])
  );

  const categoryParam = getParamValue(params.category);
  const confidenceParam = getParamValue(params.confidence);
  const probabilitiesParam = getParamValue(params.probabilities);

  const isValidCategory = Object.prototype.hasOwnProperty.call(
    WATER_CATEGORIES,
    categoryParam
  );

  if (!isValidCategory) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#071824] px-6">
        <Ionicons
          name="alert-circle-outline"
          size={65}
          color="#FACC15"
        />

        <Text className="mt-5 text-center text-xl font-extrabold text-white">
          Hasil Analisis Belum Tersedia
        </Text>

        <Text className="mt-3 text-center leading-6 text-slate-400">
          Silakan kembali ke scanner dan lakukan analisis gambar terlebih dahulu.
        </Text>

        <TouchableOpacity
          onPress={() => router.replace("/scanner")}
          className="mt-7 w-full rounded-2xl bg-cyan-500 py-4"
        >
          <Text className="text-center font-bold text-[#071824]">
            Kembali ke Scanner
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const category = categoryParam as WaterCategory;
  const result = WATER_CATEGORIES[category];

  const parsedConfidence = Number(confidenceParam);

  const confidence =
    Number.isFinite(parsedConfidence) &&
    parsedConfidence >= 0 &&
    parsedConfidence <= 100
      ? parsedConfidence
      : null;

  let parsedProbabilities: Partial<Record<WaterCategory, number>> | null = null;
  if (probabilitiesParam) {
    try {
      const obj = JSON.parse(probabilitiesParam);
      if (obj && typeof obj === "object") {
        parsedProbabilities = obj;
      }
    } catch {
      parsedProbabilities = null;
    }
  }

  const probabilityRows: {
    key: WaterCategory;
    label: string;
    value: number;
    color: string;
  }[] = [
    {
      key: "Air Bersih",
      label: "Air Bersih",
      value: parsedProbabilities?.["Air Bersih"] ?? (category === "Air Bersih" && confidence !== null ? confidence : 0),
      color: WATER_CATEGORIES["Air Bersih"].color,
    },
    {
      key: "Air Agak Kotor",
      label: "Air Agak Kotor / Keruh",
      value: parsedProbabilities?.["Air Agak Kotor"] ?? (category === "Air Agak Kotor" && confidence !== null ? confidence : 0),
      color: WATER_CATEGORIES["Air Agak Kotor"].color,
    },
    {
      key: "Air Kotor",
      label: "Air Kotor",
      value: parsedProbabilities?.["Air Kotor"] ?? (category === "Air Kotor" && confidence !== null ? confidence : 0),
      color: WATER_CATEGORIES["Air Kotor"].color,
    },
  ];

  const categoryColor = result.color;

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1 bg-[#071824]"
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 20,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}
        <View className="mb-6 flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-extrabold text-white">
              Hasil Analisis
            </Text>

            <Text className="mt-1 text-sm text-slate-400">
              HydroSense Water Scanner
            </Text>
          </View>

          <View
            className="h-11 w-11 items-center justify-center rounded-full"
            style={{
              backgroundColor: `${categoryColor}20`,
            }}
          >
            <Ionicons
              name="water"
              size={24}
              color={categoryColor}
            />
          </View>
        </View>

        {/* FOTO SAMPEL */}
        <View className="h-56 w-full overflow-hidden rounded-2xl border border-cyan-400/20 bg-[#183C4D]">
          {selectedImage && !imageError ? (
            <Image
              key={selectedImage}
              source={{ uri: selectedImage }}
              style={{
                width: "100%",
                height: "100%",
              }}
              resizeMode="contain"
              onLoad={() => {
                console.log("FOTO ANALISIS BERHASIL DIMUAT");
                setImageError(false);
              }}
              onError={(event) => {
                console.log(
                  "FOTO ANALISIS GAGAL:",
                  event.nativeEvent.error
                );
                setImageError(true);
              }}
            />
          ) : (
            <View className="flex-1 items-center justify-center px-5">
              <Ionicons
                name="image-outline"
                size={55}
                color="#8BAFBD"
              />

              <Text className="mt-3 text-center text-sm font-semibold text-slate-300">
                {imageError
                  ? "Foto tidak dapat ditampilkan"
                  : "Foto sampel tidak tersedia"}
              </Text>

              <Text className="mt-1 text-center text-xs text-slate-400">
                Silakan ambil gambar kembali melalui Scanner.
              </Text>

              <TouchableOpacity
                onPress={() => router.replace("/scanner")}
                className="mt-4 rounded-xl bg-cyan-500 px-5 py-3"
              >
                <Text className="font-bold text-[#071824]">
                  Buka Scanner
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* RINCIAN PERSENTASE TIAP KATEGORI */}
        <View className="mt-5 rounded-3xl border border-white/10 bg-[#102B3B] p-5">
          <Text className="text-sm font-bold text-white">
            Rincian Persentase Analisis
          </Text>
          <Text className="mt-1 text-xs text-slate-400">
            Distribusi probabilitas model untuk ketiga kelas air
          </Text>

          <View className="mt-4 gap-3">
            {probabilityRows.map((row) => {
              const clamped = Math.max(0, Math.min(100, row.value));
              const isWinner = row.key === category;
              return (
                <View key={row.key}>
                  <View className="flex-row items-center justify-between">
                    <Text
                      className={`text-xs ${
                        isWinner ? "font-bold text-white" : "font-medium text-slate-300"
                      }`}
                    >
                      {row.label}
                    </Text>
                    <Text
                      style={{ color: isWinner ? row.color : "#CBD5E1" }}
                      className="text-xs font-bold"
                    >
                      {clamped.toFixed(1)}%
                    </Text>
                  </View>
                  <View className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-700">
                    <View
                      style={{
                        width: `${clamped}%`,
                        backgroundColor: row.color,
                      }}
                      className="h-full rounded-full"
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* KESIMPULAN HASIL KLASIFIKASI (PERSENTASE TERTINGGI) */}
        <View className="mt-4 rounded-3xl border border-white/10 bg-[#102B3B] p-5">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm text-slate-400">
              Hasil Analisis (Persentase Tertinggi)
            </Text>

            <Ionicons
              name="checkmark-circle"
              size={21}
              color="#4ADE80"
            />
          </View>

          <Text
            style={{ color: categoryColor }}
            className="mt-2 text-2xl font-extrabold"
          >
            {category}
          </Text>

          {/* CONFIDENCE */}
          <View className="mt-4 flex-row items-center justify-between">
            <Text className="text-sm text-slate-400">
              Confidence tertinggi
            </Text>

            <Text className="font-bold text-white">
              {confidence !== null
                ? `${confidence.toFixed(1)}%`
                : "Tidak tersedia"}
            </Text>
          </View>

          <View className="mt-2 h-2 overflow-hidden rounded-full bg-slate-700">
            <View
              style={{
                width: `${confidence ?? 0}%`,
                backgroundColor: categoryColor,
              }}
              className="h-full rounded-full"
            />
          </View>

          <Text className="mt-3 text-xs leading-5 text-slate-400">
            Confidence merupakan tingkat keyakinan prediksi model,
            bukan persentase kemurnian atau keamanan air.
          </Text>
        </View>

        {/* DESKRIPSI */}
        <View className="mt-5 rounded-2xl border border-white/10 bg-[#102B3B] p-4">
          <View className="mb-2 flex-row items-center">
            <Ionicons
              name="information-circle-outline"
              size={20}
              color={categoryColor}
            />

            <Text className="ml-2 font-bold text-white">
              Deskripsi Sampel
            </Text>
          </View>

          <Text className="text-sm leading-6 text-slate-300">
            {result.description}
          </Text>
        </View>

        {/* REKOMENDASI */}
        <View className="mt-4 rounded-2xl border border-white/10 bg-[#102B3B] p-4">
          <View className="mb-2 flex-row items-center">
            <Ionicons
              name="bulb-outline"
              size={20}
              color="#FACC15"
            />

            <Text className="ml-2 font-bold text-white">
              Rekomendasi
            </Text>
          </View>

          <Text className="text-sm leading-6 text-slate-300">
            {result.recommendation}
          </Text>
        </View>

        {/* PANGGIL AQUA */}
        {!showAqua && (
          <TouchableOpacity
            onPress={() => setShowAqua(true)}
            activeOpacity={0.8}
            style={{
              backgroundColor: categoryColor,
            }}
            className="mt-6 flex-row items-center justify-center rounded-2xl py-4"
          >
            <Ionicons
              name="sparkles"
              size={20}
              color="#071824"
            />

            <Text className="ml-2 font-bold text-[#071824]">
              Panggil AQUA Assistant
            </Text>
          </TouchableOpacity>
        )}

        {/* AQUA HOLOGRAM */}
        {showAqua && (
          <View className="mt-8">
            <Text className="mb-2 text-center text-xl font-extrabold text-white">
              AQUA is appearing...
            </Text>

            <Text className="mb-2 text-center text-xs text-slate-400">
              Initializing holographic assistant
            </Text>

            <AquaHologram
              message={result.message}
              category={category}
              accentColor={categoryColor}
            />

            <TouchableOpacity
              onPress={() => setShowAqua(false)}
              className="mt-5 items-center rounded-xl border border-white/10 py-3"
            >
              <Text className="text-sm font-semibold text-slate-400">
                Tutup AQUA Assistant
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* CATATAN PENTING */}
        <View className="mt-6 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4">
          <View className="flex-row items-center">
            <Ionicons
              name="alert-circle"
              size={20}
              color="#FBBF24"
            />

            <Text className="ml-2 font-bold text-amber-300">
              Catatan Penting
            </Text>
          </View>

          <Text className="mt-2 text-xs leading-5 text-slate-300">
            HydroSense mengklasifikasikan tampilan visual air.
            Hasil ini tidak dapat memastikan kandungan bakteri,
            pH, tingkat kekeruhan terukur, maupun kelayakan air
            untuk diminum.
          </Text>
        </View>

        {/* TOMBOL NAVIGASI */}
        <View className="mt-6 flex-row gap-3 pb-4">
          <TouchableOpacity
            onPress={() => router.replace("/scanner")}
            activeOpacity={0.85}
            className="flex-1 flex-row items-center justify-center rounded-2xl bg-cyan-500 py-4"
          >
            <Ionicons name="camera" size={19} color="#FFFFFF" />
            <Text className="ml-2 font-bold text-white">Scan Ulang</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.replace("/")}
            activeOpacity={0.85}
            className="flex-1 flex-row items-center justify-center rounded-2xl border border-white/15 bg-[#102B3B] py-4"
          >
            <Ionicons name="home-outline" size={19} color="#FFFFFF" />
            <Text className="ml-2 font-bold text-white">Ke Dashboard</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
