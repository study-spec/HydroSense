
import React, { useCallback, useEffect, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Speech from "expo-speech";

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

  const speakAqua = useCallback(async () => {
    try {
      await Speech.stop();

      Speech.speak(message, {
        language: "id-ID",
        pitch: 1.12,
        rate: 0.9,
      });
    } catch (error) {
      console.log("AQUA speech error:", error);
    }
  }, [message]);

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
      if (finished) {
        speakAqua();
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

      Speech.stop();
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
              name="volume-high"
              size={20}
              color={color}
            />
          </TouchableOpacity>
        </View>

        {/* Pesan AQUA */}
        <Text className="text-[13px] leading-[21px] text-slate-200">
          {message}
        </Text>

        {/* Kategori */}
        <Text className="mt-3 text-[11px] font-semibold text-slate-400">
          Kategori terdeteksi: {category}
        </Text>
      </View>
    </View>
  );
}
