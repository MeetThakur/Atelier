export type ClothingCategory = string;

export type Season = 'All-Season' | 'Spring' | 'Summer' | 'Fall' | 'Winter';

export type SortMode = 'newest' | 'color' | 'mostWorn' | 'leastWorn' | 'name' | 'random';

export type AppTab = 'today' | 'closet' | 'looks' | 'diary';

export type Item = {
  id: string;
  name: string;
  category: ClothingCategory;
  image: string;
  original?: string;
  favorite?: boolean;
  season?: Season;
  wearCount?: number;
  lastWornDate?: string;
};

export type LookPiece = {
  itemId: string;
  image: string;
  name: string;
  category: ClothingCategory;
  x: number;
  y: number;
  scale: number;
  rotation?: number;
};

export type SavedOutfit = {
  id: string;
  name: string;
  createdAt: string;
  pieces: LookPiece[];
};

export type PieceDraft = {
  photoUri: string;
  name: string;
  category: ClothingCategory;
  season: Season;
};

export type DailyLogEntry = {
  dateKey: string;
  pieceIds: string[];
  outfitName?: string;
};

export type Wardrobe = {
  items: Item[];
  categories: ClothingCategory[];
};

export type WardrobeBackup = {
  version: 1;
  exportedAt: string;
  items: Item[];
  categories?: ClothingCategory[];
  outfits: SavedOutfit[];
  dailyLogs: Record<string, DailyLogEntry>;
};
