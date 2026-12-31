import * as FileSystem from "expo-file-system/legacy";
import type { WaterCategory } from "./waterAPI";

export type ScanHistoryItem = {
  id: string;
  category: WaterCategory;
  confidence: number;
  probabilities?: Record<WaterCategory, number>;
  imageUri: string;
  createdAt: string;
};

const HISTORY_FILE = `${FileSystem.documentDirectory}hydrosense_history.json`;
const SCANS_DIR = `${FileSystem.documentDirectory}hydrosense_scans/`;
const MAX_HISTORY_ITEMS = 50;

async function ensureScansDir() {
  const info = await FileSystem.getInfoAsync(SCANS_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(SCANS_DIR, { intermediates: true });
  }
}

export async function getScanHistory(): Promise<ScanHistoryItem[]> {
  try {
    const info = await FileSystem.getInfoAsync(HISTORY_FILE);
    if (!info.exists) {
      return [];
    }
    const raw = await FileSystem.readAsStringAsync(HISTORY_FILE);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.log("Failed to read scan history:", error);
    return [];
  }
}

export async function saveScanHistory(params: {
  category: WaterCategory;
  confidence: number;
  probabilities?: Record<WaterCategory, number>;
  imageUri: string;
}): Promise<ScanHistoryItem> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  let persistentUri = params.imageUri;

  try {
    await ensureScansDir();
    const ext = params.imageUri.split("?")[0].split(".").pop()?.toLowerCase() || "jpg";
    const dest = `${SCANS_DIR}${id}.${ext}`;
    await FileSystem.copyAsync({
      from: params.imageUri,
      to: dest,
    });
    persistentUri = dest;
  } catch (error) {
    console.log("Could not copy image to persistent storage:", error);
  }

  const newItem: ScanHistoryItem = {
    id,
    category: params.category,
    confidence: params.confidence,
    probabilities: params.probabilities,
    imageUri: persistentUri,
    createdAt: new Date().toISOString(),
  };

  const existing = await getScanHistory();
  const updated = [newItem, ...existing].slice(0, MAX_HISTORY_ITEMS);
  await FileSystem.writeAsStringAsync(HISTORY_FILE, JSON.stringify(updated));

  return newItem;
}

export async function deleteScanHistoryItem(id: string): Promise<ScanHistoryItem[]> {
  const existing = await getScanHistory();
  const target = existing.find((item) => item.id === id);
  if (target?.imageUri?.startsWith(SCANS_DIR)) {
    await FileSystem.deleteAsync(target.imageUri, { idempotent: true }).catch(() => {});
  }
  const updated = existing.filter((item) => item.id !== id);
  await FileSystem.writeAsStringAsync(HISTORY_FILE, JSON.stringify(updated));
  return updated;
}

export async function clearScanHistory(): Promise<void> {
  await FileSystem.deleteAsync(HISTORY_FILE, { idempotent: true }).catch(() => {});
  await FileSystem.deleteAsync(SCANS_DIR, { idempotent: true }).catch(() => {});
}
