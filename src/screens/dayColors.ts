import type { PiecePalette } from '../lib/palette';
import { roleOf, type Role } from '../lib/roles';
import type { DailyLogEntry, Item } from '../types';

const ORDER: Record<Role, number> = { top: 0, full: 1, bottom: 2, shoes: 3, extra: 4 };

export const headToToe = (pieces: Item[]): Item[] =>
  [...pieces].sort((a, b) => ORDER[roleOf(a.category)] - ORDER[roleOf(b.category)]);

export const dayPieces = (log: DailyLogEntry | undefined, items: Item[]): Item[] =>
  headToToe((log?.pieceIds ?? []).map((id) => items.find((item) => item.id === id)).filter((item): item is Item => Boolean(item)));

export const dayColors = (log: DailyLogEntry | undefined, items: Item[], palettes: Record<string, PiecePalette>): string[] =>
  dayPieces(log, items).slice(0, 5).map((item) => palettes[item.image]?.main ?? '#9A9A97');
