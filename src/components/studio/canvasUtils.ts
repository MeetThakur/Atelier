import { File } from 'expo-file-system';
import type { Item, SavedOutfit } from '../../types';
import type { BackdropOption, CanvasPieceData } from './canvasTypes';

export const BACKDROPS: BackdropOption[] = [
  { id: 'match', label: 'Match the outfit', bgLight: '#F3F1EA', bgDark: '#1E1E1C' },
  { id: 'silk', label: 'Muslin', bgLight: '#F6F2EA', bgDark: '#1B1A18' },
  { id: 'linen', label: 'Linen', bgLight: '#ECE4D5', bgDark: '#24211D' },
  { id: 'sage', label: 'Sage', bgLight: '#E5EDE7', bgDark: '#13241A' },
  { id: 'terracotta', label: 'Clay', bgLight: '#F3E4DF', bgDark: '#2B1612' },
  { id: 'plum', label: 'Mulberry', bgLight: '#F1E6F3', bgDark: '#241427' },
  { id: 'azure', label: 'Chambray', bgLight: '#E4EDF5', bgDark: '#13212E' },
  { id: 'noir', label: 'Charcoal', bgLight: '#181716', bgDark: '#0F0D0C' },
  { id: 'grid', label: 'Pattern paper', bgLight: '#F6F2EA', bgDark: '#1B1A18' },
];

let instanceSeq = 0;
export const nextInstanceId = (prefix = 'piece'): string => `${prefix}-${++instanceSeq}`;

export const randomRange = (min: number, max: number): number => min + Math.random() * (max - min);

export const pickRandom = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

export const formatToday = (): string =>
  new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

export const fileExists = (uri: string): boolean => {
  if (!uri.startsWith('file://')) return true;
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
};

export const resolvePieceImage = (
  piece: SavedOutfit['pieces'][number],
  items: Item[]
): string | null => {
  if (fileExists(piece.image)) return piece.image;
  const live = items.find((i) => i.id === piece.itemId);
  if (live && fileExists(live.image)) return live.image;
  return null;
};

export function generateSmartOutfit(
  items: Item[],
  canvasWidth: number,
  canvasHeight: number
): CanvasPieceData[] {
  if (items.length === 0) return [];

  const tops = items.filter((i) => i.category === 'Tops');
  const bottoms = items.filter((i) => i.category === 'Bottoms');
  const dresses = items.filter((i) => i.category === 'Dresses');
  const shoes = items.filter((i) => i.category === 'Shoes');
  const accessories = items.filter((i) => i.category === 'Accessories');

  const chosenPieces: Item[] = [];

  // Decide outfit strategy: Dress-based vs Top+Bottom based
  const useDress = dresses.length > 0 && (tops.length === 0 || bottoms.length === 0 || Math.random() > 0.5);

  if (useDress) {
    chosenPieces.push(pickRandom(dresses));
  } else {
    if (tops.length > 0) chosenPieces.push(pickRandom(tops));
    if (bottoms.length > 0) chosenPieces.push(pickRandom(bottoms));
  }

  if (shoes.length > 0) chosenPieces.push(pickRandom(shoes));
  if (accessories.length > 0) chosenPieces.push(pickRandom(accessories));

  if (chosenPieces.length === 0) {
    chosenPieces.push(pickRandom(items));
  }

  const cx = canvasWidth / 2 - 90;
  const cy = canvasHeight / 2 - 110;

  return chosenPieces.map((item, idx) => {
    let xOffset = 0;
    let yOffset = 0;
    let scale = 1.0;

    if (item.category === 'Tops') {
      xOffset = randomRange(-30, 20);
      yOffset = -120;
      scale = 1.05;
    } else if (item.category === 'Bottoms') {
      xOffset = randomRange(-20, 30);
      yOffset = 40;
      scale = 1.0;
    } else if (item.category === 'Dresses') {
      xOffset = 0;
      yOffset = -50;
      scale = 1.15;
    } else if (item.category === 'Shoes') {
      xOffset = randomRange(-40, 40);
      yOffset = 180;
      scale = 0.85;
    } else if (item.category === 'Accessories') {
      xOffset = randomRange(70, 110);
      yOffset = randomRange(-130, -30);
      scale = 0.75;
    } else {
      xOffset = randomRange(-50, 50);
      yOffset = randomRange(-60, 60);
    }

    return {
      instanceId: nextInstanceId('smart'),
      item,
      scale,
      zIndex: idx + 1,
      x: Math.max(10, Math.min(canvasWidth - 190, cx + xOffset)),
      y: Math.max(10, Math.min(canvasHeight - 230, cy + yOffset)),
    };
  });
}
