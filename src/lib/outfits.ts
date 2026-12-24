import { PIECE_HEIGHT, PIECE_WIDTH } from '../constants';
import type { Item, LookPiece, SavedOutfit } from '../types';
import { fileExists } from './files';
import { hexToLch } from './oklch';
import type { PiecePalette } from './palette';
import { roleOf, type Role } from './roles';

export type Placed = { id: string; itemId: string; image: string; name: string; category: string; x: number; y: number; scale: number; rotation: number };

const SPOTS: Record<Role, { cx: number; cy: number; scale: number }> = {
  top: { cx: 150, cy: 112, scale: 1.24 },
  full: { cx: 150, cy: 190, scale: 2.02 },
  bottom: { cx: 150, cy: 318, scale: 1.5 },
  shoes: { cx: 112, cy: 502, scale: 0.86 },
  extra: { cx: 262, cy: 452, scale: 0.72 },
};

const LAYER: Record<Role, number> = { bottom: 0, full: 1, top: 2, shoes: 3, extra: 4 };

export function arrange(items: Item[]): Placed[] {
  const seen: Partial<Record<Role, number>> = {};
  return [...items]
    .sort((a, b) => LAYER[roleOf(a.category)] - LAYER[roleOf(b.category)])
    .map((item) => {
      const role = roleOf(item.category);
      const order = seen[role] ?? 0;
      seen[role] = order + 1;
      const spot = SPOTS[role];
      const cx = spot.cx + (role === 'extra' ? (order % 2 === 0 ? 0 : -228) : order * 96);
      const cy = spot.cy + (role === 'extra' ? Math.floor(order / 2) * -150 - (order % 2) * 150 : order * 26);
      return {
        id: `${item.id}-${order}`,
        itemId: item.id,
        image: item.image,
        name: item.name,
        category: item.category,
        x: cx - PIECE_WIDTH / 2,
        y: cy - PIECE_HEIGHT / 2,
        scale: spot.scale,
        rotation: 0,
      };
    });
}

export const placedToLook = (placed: Placed[]): LookPiece[] =>
  placed.map(({ itemId, image, name, category, x, y, scale, rotation }) => ({ itemId, image, name, category, x, y, scale, rotation }));

const pieceImage = (piece: LookPiece, live: Item | undefined): string | null =>
  live && fileExists(live.image) ? live.image : fileExists(piece.image) ? piece.image : null;

export const unresolvedPieces = (look: SavedOutfit, items: Item[]): LookPiece[] =>
  look.pieces.filter((piece) => pieceImage(piece, items.find((item) => item.id === piece.itemId)) === null);

export function lookToPlaced(look: SavedOutfit, items: Item[]): Placed[] {
  return look.pieces.flatMap((piece, index) => {
    const live = items.find((item) => item.id === piece.itemId);
    const image = pieceImage(piece, live);
    if (!image) return [];
    return [{
      id: `${piece.itemId}-${index}`,
      itemId: piece.itemId,
      image,
      name: live?.name ?? piece.name,
      category: live?.category ?? piece.category,
      x: piece.x ?? 50,
      y: piece.y ?? 50,
      scale: piece.scale ?? 1,
      rotation: piece.rotation ?? 0,
    }];
  });
}

export function bounds(placed: Placed[]) {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const piece of placed) {
    const angle = (piece.rotation * Math.PI) / 180;
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const w = (PIECE_WIDTH * cos + PIECE_HEIGHT * sin) * piece.scale;
    const h = (PIECE_WIDTH * sin + PIECE_HEIGHT * cos) * piece.scale;
    const cx = piece.x + PIECE_WIDTH / 2;
    const cy = piece.y + PIECE_HEIGHT / 2;
    left = Math.min(left, cx - w / 2);
    right = Math.max(right, cx + w / 2);
    top = Math.min(top, cy - h / 2);
    bottom = Math.max(bottom, cy + h / 2);
  }
  return placed.length === 0 ? { left: 0, top: 0, width: 1, height: 1 } : { left, top, width: right - left, height: bottom - top };
}

const WEIGHT: Record<Role, number> = { full: 1.3, top: 1.1, bottom: 1, extra: 0.55, shoes: 0.45 };

export function leadColor(pieces: { image: string; category: string }[], palettes: Record<string, PiecePalette>): string | null {
  let lead: string | null = null;
  let best = 0;
  for (const piece of pieces) {
    const main = palettes[piece.image]?.main;
    if (!main) continue;
    const score = WEIGHT[roleOf(piece.category)] * (0.03 + Math.min(hexToLch(main).c, 0.16));
    if (score > best) {
      best = score;
      lead = main;
    }
  }
  return lead;
}

const pick = <T,>(list: T[]): T | undefined => list[Math.floor(Math.random() * list.length)];

export function suggestOutfit(items: Item[]): Item[] {
  const by = (role: Role) => items.filter((item) => roleOf(item.category) === role);
  const full = by('full');
  const useFull = full.length > 0 && (by('top').length === 0 || by('bottom').length === 0 || Math.random() > 0.65);
  const chosen = useFull ? [pick(full)] : [pick(by('top')), pick(by('bottom'))];
  return [...chosen, pick(by('shoes')), pick(by('extra'))].filter((item): item is Item => Boolean(item));
}
