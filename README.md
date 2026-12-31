# HydroSense

Aplikasi mobile Android berbasis **React Native (Expo)** untuk klasifikasi tampilan visual kualitas air secara **100% offline** menggunakan model *Deep Learning* **EfficientNetB0** (TensorFlow Lite).

## Fitur Utama
- **Water Scanner:** Klasifikasi gambar air dari kamera atau galeri ke dalam 3 kategori (*Air Bersih*, *Air Agak Kotor / Keruh*, dan *Air Kotor*).
- **100% Offline AI:** Inferensi langsung di perangkat menggunakan `best_efficientnetb0.tflite` (~7,72 MB) via `react-native-fast-tflite`.
- **Rincian Hasil Analisis:** Menampilkan persentase probabilitas untuk ketiga kategori beserta kesimpulan tertinggi.
- **Riwayat Analisis:** Menyimpan foto dan hasil scan secara lokal di perangkat.
- **AQUA Assistant:** Asisten interaktif dengan tanya-jawab cepat dan suara Bahasa Indonesia offline (`expo-audio`).

## Performa Model (Data Test: 41 Gambar)
Total dataset: **251 gambar** (`air_bersih`: 83, `air_agak_keruh`: 84, `air_kotor`: 84) | Split 70% Train / 15% Val / 15% Test.

| Model | Test Loss | Test Accuracy | Macro F1-Score |
| :--- | :---: | :---: | :---: |
| MobileNetV2 | 0.3327 | 95.12% | 95.15% |
| ResNet50V2 | 0.2019 | 97.56% | 97.53% |
| **EfficientNetB0** | **0.1990** | **97.56%** | **97.53%** |

## Instalasi APK
Unduh file `.apk` terbaru pada halaman **Releases**, lalu install langsung di perangkat Android (`arm64-v8a`). Tidak memerlukan koneksi internet maupun server tambahan.

## Build Lokal (Android)
```bash
npm install
cd android
set ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk
gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```
File APK dihasilkan di `android/app/build/outputs/apk/release/app-release.apk`.

## Catatan
Hasil klasifikasi hanya berdasarkan **tampilan visual** air dan tidak dapat menggantikan uji laboratorium (pH, TDS, bakteri, maupun kelayakan minum).