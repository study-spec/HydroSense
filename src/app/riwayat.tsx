import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";

import {
  clearScanHistory,
  deleteScanHistoryItem,
  getScanHistory,
  type ScanHistoryItem,
} from "../services/scanHistory";
import { setLatestScanImageUri } from "../services/scanSession";

const CATEGORY_COLORS: Record<string, string> = {
  "Air Bersih": "#20CFFF",
  "Air Agak Kotor": "#CBD5E1",
  "Air Kotor": "#D99A55",
};

function formatTimestamp(isoString: string) {
  try {
    const date = new Date(isoString);
    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return isoString;
  }
}

export default function RiwayatScreen() {
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getScanHistory().then((items) => {
        if (active) setHistory(items);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const handleOpenDetail = (item: ScanHistoryItem) => {
    setLatestScanImageUri(item.imageUri);
    router.push({
      pathname: "/analisis",
      params: {
        category: item.category,
        confidence: String(item.confidence),
        probabilities: item.probabilities
          ? JSON.stringify(item.probabilities)
          : "",
        imageUri: item.imageUri,
      },
    });
  };

  const handleDeleteItem = (id: string) => {
    Alert.alert(
      "Hapus Riwayat",
      "Hapus hasil analisis ini dari riwayat?",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            const updated = await deleteScanHistoryItem(id);
            setHistory(updated);
          },
        },
      ]
    );
  };

  const handleClearAll = () => {
    Alert.alert(
      "Hapus Semua Riwayat",
      "Semua riwayat analisis dan foto tersimpan akan dihapus. Lanjutkan?",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus Semua",
          style: "destructive",
          onPress: async () => {
            await clearScanHistory();
            setHistory([]);
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      className="flex-1 bg-[#071824]"
    >
      {/* HEADER */}
      <View className="flex-row items-center justify-between px-5 py-4">
        <View className="mr-3 flex-1">
          <Text className="text-2xl font-extrabold text-white">
            Riwayat Analisis
          </Text>
          <Text className="mt-1 text-sm text-slate-400">
            Ketuk item untuk melihat detail hasil analisis
          </Text>
        </View>

        {history.length > 0 ? (
          <TouchableOpacity
            onPress={handleClearAll}
            className="shrink-0 rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2"
          >
            <Text className="text-xs font-bold text-red-300">Hapus Semua</Text>
          </TouchableOpacity>
        ) : (
          <View className="h-11 w-11 items-center justify-center rounded-full bg-cyan-400/10">
            <Ionicons name="time-outline" size={24} color="#20CFFF" />
          </View>
        )}
      </View>

      {history.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-[#102B3B]">
            <Ionicons name="water-outline" size={40} color="#20CFFF" />
          </View>

          <Text className="mt-5 text-center text-xl font-extrabold text-white">
            Belum Ada Riwayat Analisis
          </Text>

          <Text className="mt-2 text-center leading-6 text-slate-400">
            Lakukan pemindaian sampel air di halaman Scanner untuk menyimpan dan melihat riwayat analisis.
          </Text>

          <TouchableOpacity
            onPress={() => router.push("/scanner")}
            className="mt-7 w-full rounded-2xl bg-cyan-500 py-4"
          >
            <Text className="text-center font-bold text-white">
              Mulai Scan Sekarang
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
          ItemSeparatorComponent={() => <View className="h-3" />}
          renderItem={({ item }) => {
            const accent = CATEGORY_COLORS[item.category] ?? "#20CFFF";
            return (
              <TouchableOpacity
                onPress={() => handleOpenDetail(item)}
                activeOpacity={0.85}
                className="flex-row items-center rounded-2xl border border-white/10 bg-[#102B3B] p-3"
              >
                <Image
                  source={{ uri: item.imageUri }}
                  className="h-16 w-16 rounded-xl bg-[#071824]"
                  resizeMode="cover"
                />

                <View className="ml-3 flex-1">
                  <Text
                    style={{ color: accent }}
                    className="text-base font-extrabold"
                  >
                    {item.category}
                  </Text>

                  <Text className="mt-0.5 text-xs font-semibold text-slate-200">
                    Confidence: {item.confidence.toFixed(1)}%
                  </Text>

                  <Text className="mt-1 text-xs text-slate-400">
                    {formatTimestamp(item.createdAt)}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => handleDeleteItem(item.id)}
                  hitSlop={10}
                  className="mr-2 p-2"
                >
                  <Ionicons name="trash-outline" size={18} color="#94A3B8" />
                </TouchableOpacity>

                <Ionicons name="chevron-forward" size={20} color="#64748B" />
              </TouchableOpacity>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
