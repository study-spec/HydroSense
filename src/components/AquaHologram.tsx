
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";

type WaterCategory =
  | "Air Bersih"
  | "Air Agak Kotor"
  | "Air Kotor";

type AquaHologramProps = {
  message: string;
  category: WaterCategory;
  accentColor?: string;
};

const MASCOTS: Record<WaterCategory, any> = {
  "Air Bersih": require("../../assets/images/aqua-jernih.png"),
  "Air Agak Kotor": require("../../assets/images/aqua-abu-abu.png"),
  "Air Kotor": require("../../assets/images/aqua-coklat.png"),
};

const CATEGORY_COLORS: Record<WaterCategory, string> = {
  "Air Bersih": "#20CFFF",
  "Air Agak Kotor": "#CBD5E1",
  "Air Kotor": "#D99A55",
};

type QaKey = "ringkasan" | "penyebab" | "keamanan" | "solusi";

const QA_OPTIONS: { key: QaKey; label: string }[] = [
  { key: "ringkasan", label: "Ringkasan" },
  { key: "penyebab", label: "Penyebab?" },
  { key: "keamanan", label: "Aman dipakai?" },
  { key: "solusi", label: "Saran & Solusi" },
];

const AQUA_AUDIO: Record<WaterCategory, Record<QaKey, number>> = {
  "Air Bersih": {
    ringkasan: require("../../assets/audio/bersih_ringkasan.mp3"),
    penyebab: require("../../assets/audio/bersih_penyebab.mp3"),
    keamanan: require("../../assets/audio/bersih_keamanan.mp3"),
    solusi: require("../../assets/audio/bersih_solusi.mp3"),
  },
  "Air Agak Kotor": {
    ringkasan: require("../../assets/audio/agak_kotor_ringkasan.mp3"),
    penyebab: require("../../assets/audio/agak_kotor_penyebab.mp3"),
    keamanan: require("../../assets/audio/agak_kotor_keamanan.mp3"),
    solusi: require("../../assets/audio/agak_kotor_solusi.mp3"),
  },
  "Air Kotor": {
    ringkasan: require("../../assets/audio/kotor_ringkasan.mp3"),
    penyebab: require("../../assets/audio/kotor_penyebab.mp3"),
    keamanan: require("../../assets/audio/kotor_keamanan.mp3"),
    solusi: require("../../assets/audio/kotor_solusi.mp3"),
  },
};

const QA_RESPONSES: Record<WaterCategory, Record<Exclude<QaKey, "ringkasan">, string>> = {
  "Air Bersih": {
    penyebab:
      "Air terlihat jernih tanpa suspensi warna atau partikel besar yang tertangkap kamera.",
    keamanan:
      "Secara visual tampak bersih, namun kejernihan visual belum menjamin bebas bakteri atau zat kimia terlarut. Untuk air minum, tetap pastikan sudah dimasak atau difilter.",
    solusi:
      "Simpan di wadah tertutup yang bersih. Jika ragu untuk konsumsi, lakukan perebusan atau uji TDS/pH sederhana.",
  },
  "Air Agak Kotor": {
    penyebab:
      "Kekeruhan ringan biasanya disebabkan oleh partikel halus tersuspensi (endapan, busa sabun tipis, atau mineral/lumpur ringan).",
    keamanan:
      "Tidak disarankan langsung diminum. Untuk keperluan mencuci atau menyiram masih memungkinkan tergantung sumber airnya.",
    solusi:
      "Diamkan air beberapa jam agar partikel mengendap, lalu saring menggunakan kain bersih atau filter karbon/pasir sebelum digunakan.",
  },
  "Air Kotor": {
    penyebab:
      "Warna pekat atau sangat keruh menandakan tingginya partikel lumpur, bahan organik, atau kontaminan visual lain.",
    keamanan:
      "Hindari penggunaan untuk minum, memasak, maupun kontak langsung dengan kulit sensitif sebelum diolah.",
    solusi:
      "Lakukan penyaringan bertingkat (koagulasi/tawas + filtrasi pasir-karbon) atau gunakan sumber air lain yang lebih bersih.",
  },
};

export default function AquaHologram({
  message,
  category,
  accentColor,
}: AquaHologramProps) {
  const color = accentColor || CATEGORY_COLORS[category];
  const mascot = MASCOTS[category];

  // Ukuran maskot berdasarkan kategori
  const mascotSize =
    category === "Air Bersih"
      ? { width: 200, height: 220 }
      : { width: 230, height: 250 };

  // Animasi kemunculan
  const [characterY] = useState(() => new Animated.Value(90));
  const [characterOpacity] = useState(() => new Animated.Value(0));
  const [characterScale] = useState(() => new Animated.Value(0.65));

  // Animasi melayang
  const [floatY] = useState(() => new Animated.Value(0));

  // Gerakan tubuh kanan-kiri
  const [sway] = useState(() => new Animated.Value(0));

  // Animasi kedipan
  const [blink] = useState(() => new Animated.Value(0));

  // Efek hologram
  const [glow] = useState(() => new Animated.Value(0.35));
  const [rippleScale] = useState(() => new Animated.Value(0.5));
  const [rippleOpacity] = useState(() => new Animated.Value(0.8));
  const [scanY] = useState(() => new Animated.Value(-120));

  const [activeQa, setActiveQa] = useState<QaKey>("ringkasan");
  const [typedState, setTypedState] = useState({ text: "", len: 0 });
  const hasEnteredRef = useRef(false);

  const activeAudioSource = AQUA_AUDIO[category][activeQa];
  const player = useAudioPlayer(activeAudioSource);
  const playerRef = useRef(player);
  useEffect(() => {
    playerRef.current = player;
  }, [player]);
  const playerStatus = useAudioPlayerStatus(player);
  const isSpeaking = playerStatus.playing;

  const activeMessage =
    activeQa === "ringkasan" ? message : QA_RESPONSES[category][activeQa];
  const displayedText =
    typedState.text === activeMessage
      ? activeMessage.slice(0, typedState.len)
      : "";

  // Efek mengetik (typewriter) untuk respon AQUA
  useEffect(() => {
    let index = 0;
    const timer = setInterval(() => {
      index += 3;
      setTypedState({ text: activeMessage, len: index });
      if (index >= activeMessage.length) {
        clearInterval(timer);
      }
    }, 18);

    return () => clearInterval(timer);
  }, [activeMessage]);

  const speakAqua = useCallback(() => {
    try {
      if (isSpeaking) {
        player.pause();
        return;
      }
      player.seekTo(0);
      player.play();
    } catch (error) {
      console.log("AQUA audio error:", error);
    }
  }, [isSpeaking, player]);

  useEffect(() => {
    characterY.setValue(90);
    characterOpacity.setValue(0);
    characterScale.setValue(0.65);

    // Kemunculan AQUA
    const entranceAnimation = Animated.parallel([
      Animated.timing(characterY, {
        toValue: 0,
        duration: 900,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),

      Animated.timing(characterOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),

      Animated.spring(characterScale, {
        toValue: 1,
        friction: 5,
        tension: 45,
        useNativeDriver: true,
      }),
    ]);

    entranceAnimation.start(({ finished }) => {
      if (finished && !hasEnteredRef.current) {
        hasEnteredRef.current = true;
        try {
          playerRef.current.seekTo(0);
          playerRef.current.play();
        } catch (error) {
          console.log("AQUA auto-play error:", error);
        }
      }
    });

    // Melayang naik-turun
    const floatAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, {
          toValue: -9,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatY, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    // Gerakan tubuh kanan-kiri
    const swayAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(sway, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(sway, {
          toValue: -1,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(sway, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    // Kedipan mata
    const blinkAnimation = Animated.loop(
      Animated.sequence([
        Animated.delay(2200),
        Animated.timing(blink, {
          toValue: 1,
          duration: 90,
          useNativeDriver: true,
        }),
        Animated.timing(blink, {
          toValue: 0,
          duration: 130,
          useNativeDriver: true,
        }),
        Animated.delay(2800),
      ])
    );

    // Cahaya hologram berdenyut
    const glowAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, {
          toValue: 0.9,
          duration: 1300,
          useNativeDriver: true,
        }),
        Animated.timing(glow, {
          toValue: 0.35,
          duration: 1300,
          useNativeDriver: true,
        }),
      ])
    );

    // Lingkaran radar
    const rippleAnimation = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(rippleScale, {
            toValue: 1.7,
            duration: 1800,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(rippleScale, {
            toValue: 0.5,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),

        Animated.sequence([
          Animated.timing(rippleOpacity, {
            toValue: 0,
            duration: 1800,
            useNativeDriver: true,
          }),
          Animated.timing(rippleOpacity, {
            toValue: 0.8,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    // Garis pemindai
    const scanAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(scanY, {
          toValue: 120,
          duration: 2200,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(scanY, {
          toValue: -120,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );

    floatAnimation.start();
    swayAnimation.start();
    blinkAnimation.start();
    glowAnimation.start();
    rippleAnimation.start();
    scanAnimation.start();

    return () => {
      entranceAnimation.stop();
      floatAnimation.stop();
      swayAnimation.stop();
      blinkAnimation.stop();
      glowAnimation.stop();
      rippleAnimation.stop();
      scanAnimation.stop();
    };
  }, [
    blink,
    category,
    characterOpacity,
    characterScale,
    characterY,
    floatY,
    glow,
    message,
    rippleOpacity,
    rippleScale,
    scanY,
    speakAqua,
    sway,
  ]);

  const rotate = sway.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ["-2deg", "0deg", "2deg"],
  });

  const blinkOpacity = blink.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <View className="w-full items-center px-4">

      {/* AREA HOLOGRAM */}
      <View className="h-[290px] w-[290px] items-center justify-center overflow-hidden">

        {/* Radar luar */}
        <Animated.View
          className="absolute h-[145px] w-[145px] rounded-full border-2"
          style={{
            borderColor: color,
            opacity: rippleOpacity,
            transform: [{ scale: rippleScale }],
          }}
        />

        {/* Radar statis */}
        <View
          className="absolute h-[250px] w-[250px] items-center justify-center rounded-full border"
          style={{ borderColor: `${color}35` }}
        >
          <View
            className="absolute h-[210px] w-[210px] rounded-full border"
            style={{ borderColor: `${color}50` }}
          />

          <View
            className="absolute h-[165px] w-[165px] rounded-full border"
            style={{ borderColor: `${color}65` }}
          />
        </View>

        {/* Cahaya hologram */}
        <Animated.View
          className="absolute h-[170px] w-[170px] rounded-full"
          style={{
            backgroundColor: color,
            opacity: glow,
          }}
        />

        {/* KARAKTER AQUA */}
        <Animated.View
          className="z-10 h-[250px] w-[230px] items-center justify-center"
          style={{
            opacity: characterOpacity,
            transform: [
              { translateY: characterY },
              { translateY: floatY },
              { scale: characterScale },
              { rotate },
            ],
          }}
        >
          <Image
            source={mascot}
            style={{
              width: mascotSize.width,
              height: mascotSize.height,
            }}
            resizeMode="contain"
          />

          {/* Efek kedipan */}
          <Animated.View
            pointerEvents="none"
            className="absolute left-[42%] top-[44%] z-20 h-[7px] w-[38px] rounded-full"
            style={{
              backgroundColor: color,
              opacity: blinkOpacity,
            }}
          />
        </Animated.View>

        {/* Garis pemindai */}
        <Animated.View
          pointerEvents="none"
          className="absolute z-20 h-[2px] w-[230px]"
          style={{
            backgroundColor: color,
            shadowColor: color,
            shadowOpacity: 0.9,
            shadowRadius: 8,
            elevation: 5,
            opacity: 0.65,
            transform: [{ translateY: scanY }],
          }}
        />
      </View>

      {/* STATUS SISTEM */}
      <View className="mb-4 mt-1 flex-row items-center justify-center">
        <View
          className="mr-2 h-[7px] w-[7px] rounded-full"
          style={{ backgroundColor: color }}
        />

        <Text
          className="text-[11px] font-extrabold tracking-[2px]"
          style={{ color }}
        >
          AQUA SYSTEM ONLINE
        </Text>
      </View>

      {/* KOTAK PENJELASAN */}
      <View
        className="w-full rounded-[18px] border bg-[#0A192D]/95 p-4"
        style={{ borderColor: `${color}65` }}
      >
        <View className="mb-3 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Ionicons
              name="water"
              size={18}
              color={color}
            />

            <Text
              className="text-xs font-extrabold tracking-[1.5px]"
              style={{ color }}
            >
              AQUA ANALYSIS
            </Text>
          </View>

          <TouchableOpacity
            onPress={speakAqua}
            activeOpacity={0.7}
            className="h-[38px] w-[38px] items-center justify-center rounded-xl"
            style={{ backgroundColor: `${color}20` }}
          >
            <Ionicons
              name={isSpeaking ? "stop-circle-outline" : "volume-high"}
              size={20}
              color={color}
            />
          </TouchableOpacity>
        </View>

        {/* Pesan AQUA (Typewriter) */}
        <Text className="text-[13px] leading-[21px] text-slate-200">
          {displayedText}
        </Text>

        {/* Pilihan Tanya Cepat Interaktif */}
        <View className="mt-4 flex-row flex-wrap gap-2">
          {QA_OPTIONS.map((opt) => {
            const isActive = activeQa === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                onPress={() => {
                  setActiveQa(opt.key);
                  setTimeout(() => {
                    try {
                      playerRef.current.seekTo(0);
                      playerRef.current.play();
                    } catch {}
                  }, 120);
                }}
                activeOpacity={0.8}
                className="rounded-xl border px-3 py-1.5"
                style={{
                  borderColor: isActive ? color : "rgba(255,255,255,0.15)",
                  backgroundColor: isActive ? `${color}22` : "rgba(255,255,255,0.04)",
                }}
              >
                <Text
                  className="text-xs font-semibold"
                  style={{ color: isActive ? color : "#CBD5E1" }}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Kategori */}
        <Text className="mt-3 text-[11px] font-semibold text-slate-400">
          Kategori terdeteksi: {category}
        </Text>
      </View>
    </View>
  );
}
