import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEY, WARDROBE_STORAGE_KEY, DEFAULT_CATEGORIES, OUTFITS_STORAGE_KEY, DAILY_LOGS_STORAGE_KEY } from '../constants';
import type { Item, SavedOutfit, DailyLogEntry, Wardrobe, WardrobeBackup } from '../types';

function normalizeWardrobe(items: Item[], storedCategories: readonly string[] = DEFAULT_CATEGORIES): Wardrobe {
  const names = new Map<string, string>();
  for (const value of [...storedCategories, ...items.map((item) => item.category)]) {
    if (typeof value !== 'string') continue;
    const name = value.trim();
    const key = name.toLowerCase();
    if (name && key !== 'all' && !names.has(key)) names.set(key, name);
  }
  const categories = names.size > 0 ? [...names.values()] : [...DEFAULT_CATEGORIES];
  return {
    categories,
    items: items.map((item) => ({
      ...item,
      category: names.get(typeof item.category === 'string' ? item.category.trim().toLowerCase() : '') ?? categories[0],
    })),
  };
}

export async function loadWardrobe(): Promise<Wardrobe> {
  const raw = await AsyncStorage.getItem(WARDROBE_STORAGE_KEY);
  if (raw) {
    const { items, categories } = JSON.parse(raw) as Wardrobe;
    return normalizeWardrobe(items, categories);
  }
  const legacy = await AsyncStorage.getItem(STORAGE_KEY);
  return normalizeWardrobe(legacy ? JSON.parse(legacy) as Item[] : []);
}

export function saveWardrobe(wardrobe: Wardrobe): Promise<void> {
  return AsyncStorage.setItem(WARDROBE_STORAGE_KEY, JSON.stringify(wardrobe));
}

export async function loadOutfits(): Promise<SavedOutfit[]> {
  try {
    const raw = await AsyncStorage.getItem(OUTFITS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedOutfit[]) : [];
  } catch {
    return [];
  }
}

export function saveOutfits(outfits: SavedOutfit[]): Promise<void> {
  return AsyncStorage.setItem(OUTFITS_STORAGE_KEY, JSON.stringify(outfits));
}

export async function loadDailyLogs(): Promise<Record<string, DailyLogEntry>> {
  try {
    const raw = await AsyncStorage.getItem(DAILY_LOGS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, DailyLogEntry>) : {};
  } catch {
    return {};
  }
}

export function saveDailyLogs(logs: Record<string, DailyLogEntry>): Promise<void> {
  return AsyncStorage.setItem(DAILY_LOGS_STORAGE_KEY, JSON.stringify(logs));
}

export async function exportFullBackup(): Promise<string> {
  const [wardrobe, outfits, dailyLogs] = await Promise.all([
    loadWardrobe(),
    loadOutfits(),
    loadDailyLogs(),
  ]);

  const backup: WardrobeBackup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    ...wardrobe,
    outfits,
    dailyLogs,
  };

  return JSON.stringify(backup, null, 2);
}

export async function importFullBackup(rawJson: string): Promise<Wardrobe & { outfits: SavedOutfit[]; dailyLogs: Record<string, DailyLogEntry> }> {
  const parsed = JSON.parse(rawJson) as Partial<WardrobeBackup>;
  if (!parsed || !Array.isArray(parsed.items)) {
    throw new Error('Invalid backup file structure: missing items array');
  }

  const wardrobe = normalizeWardrobe(parsed.items, Array.isArray(parsed.categories) ? parsed.categories : undefined);
  const outfits = Array.isArray(parsed.outfits) ? (parsed.outfits as SavedOutfit[]) : [];
  const dailyLogs = parsed.dailyLogs && typeof parsed.dailyLogs === 'object' ? (parsed.dailyLogs as Record<string, DailyLogEntry>) : {};

  await Promise.all([
    saveWardrobe(wardrobe),
    saveOutfits(outfits),
    saveDailyLogs(dailyLogs),
  ]);

  return { ...wardrobe, outfits, dailyLogs };
}
