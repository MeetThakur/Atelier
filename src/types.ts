export type ClothingCategory = string;
export type Category = string;

export type Season = 'All-Season' | 'Spring' | 'Summer' | 'Fall' | 'Winter';

export type SortMode = 'newest' | 'favorites' | 'name' | 'random';

export type AppTab = 'archive' | 'canvas' | 'stats';

export type Item = {
  id: string;
  name: string;
  category: ClothingCategory;
  image: string;
  favorite?: boolean;
  season?: Season;
  wearCount?: number;
  lastWornDate?: string;
};

export type SavedOutfit = {
  id: string;
  name: string;
  createdAt: string;
  pieces: {
    itemId: string;
    image: string;
    name: string;
    category: ClothingCategory;
    x: number;
    y: number;
    scale: number;
  }[];
};

export type NewItemDraft = {
  photoUris: string[];
  name: string;
  category: ClothingCategory;
  season?: Season;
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
