import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEY, WARDROBE_STORAGE_KEY, DEFAULT_CATEGORIES, OUTFITS_STORAGE_KEY, DAILY_LOGS_STORAGE_KEY, PALETTES_STORAGE_KEY } from '../constants';
import type { PiecePalette } from './palette';
import { closetFolder, rebase } from './paths';
import type { Item, SavedOutfit, DailyLogEntry, Wardrobe, WardrobeBackup } from '../types';

const localItems = (items: Item[]): Item[] => {
  const folder = closetFolder().uri;
  return items.map((item) => ({ ...item, image: rebase(item.image, folder), ...(item.original ? { original: rebase(item.original, folder) } : {}) }));
};

const localLooks = (looks: SavedOutfit[]): SavedOutfit[] => {
  const folder = closetFolder().uri;
  return looks.map((look) => ({ ...look, pieces: look.pieces.map((piece) => ({ ...piece, image: rebase(piece.image, folder) })) }));
};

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
    items: localItems(items).map((item) => ({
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
  const raw = await AsyncStorage.getItem(OUTFITS_STORAGE_KEY);
  return raw ? localLooks(JSON.parse(raw) as SavedOutfit[]) : [];
}

export function saveOutfits(outfits: SavedOutfit[]): Promise<void> {
  return AsyncStorage.setItem(OUTFITS_STORAGE_KEY, JSON.stringify(outfits));
}

export async function loadDailyLogs(): Promise<Record<string, DailyLogEntry>> {
  const raw = await AsyncStorage.getItem(DAILY_LOGS_STORAGE_KEY);
  return raw ? (JSON.parse(raw) as Record<string, DailyLogEntry>) : {};
}

export function saveDailyLogs(logs: Record<string, DailyLogEntry>): Promise<void> {
  return AsyncStorage.setItem(DAILY_LOGS_STORAGE_KEY, JSON.stringify(logs));
}

export async function loadPalettes(): Promise<Record<string, PiecePalette>> {
  try {
    const raw = await AsyncStorage.getItem(PALETTES_STORAGE_KEY);
    if (!raw) return {};
    const folder = closetFolder().uri;
    return Object.fromEntries(Object.entries(JSON.parse(raw) as Record<string, PiecePalette>).map(([uri, palette]) => [rebase(uri, folder), palette]));
  } catch {
    return {};
  }
}

export function savePalettes(palettes: Record<string, PiecePalette>): Promise<void> {
  return AsyncStorage.setItem(PALETTES_STORAGE_KEY, JSON.stringify(palettes));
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

export type Snapshot = Wardrobe & { outfits: SavedOutfit[]; dailyLogs: Record<string, DailyLogEntry> };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const hasText = (value: Record<string, unknown>, keys: string[]) => keys.every((key) => typeof value[key] === 'string');
const isItem = (value: unknown) => isRecord(value) && hasText(value, ['id', 'name', 'category', 'image']);
const isPiece = (value: unknown) =>
  isRecord(value) && hasText(value, ['itemId', 'image', 'name', 'category']) && ['x', 'y', 'scale'].every((key) => value[key] === undefined || Number.isFinite(value[key]));
const isLook = (value: unknown) => isRecord(value) && hasText(value, ['id', 'name']) && Array.isArray(value.pieces) && value.pieces.every(isPiece);
const isLog = (value: unknown) => isRecord(value) && Array.isArray(value.pieceIds) && value.pieceIds.every((id) => typeof id === 'string');

export function parseBackup(raw: string): Snapshot {
  const parsed: unknown = JSON.parse(raw);
  if (!isRecord(parsed) || parsed.version !== 1 || !Array.isArray(parsed.items) || !parsed.items.every(isItem)) {
    throw new Error('This file isn’t an Atelier backup.');
  }
  const outfits = parsed.outfits ?? [];
  const dailyLogs = parsed.dailyLogs ?? {};
  if (!Array.isArray(outfits) || !outfits.every(isLook) || !isRecord(dailyLogs) || !Object.values(dailyLogs).every(isLog)) {
    throw new Error('This backup is damaged.');
  }
  return {
    ...normalizeWardrobe(parsed.items as Item[], Array.isArray(parsed.categories) ? parsed.categories : undefined),
    outfits: localLooks(outfits as SavedOutfit[]),
    dailyLogs: dailyLogs as Record<string, DailyLogEntry>,
  };
}

export function saveSnapshot({ items, categories, outfits, dailyLogs }: Snapshot): Promise<void> {
  return AsyncStorage.multiSet([
    [WARDROBE_STORAGE_KEY, JSON.stringify({ items, categories })],
    [OUTFITS_STORAGE_KEY, JSON.stringify(outfits)],
    [DAILY_LOGS_STORAGE_KEY, JSON.stringify(dailyLogs)],
  ]);
}
