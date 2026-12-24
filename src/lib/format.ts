import type { Item, Season } from '../types';

export const formatSeason = (season?: Season): string =>
  !season || season === 'All-Season' ? 'All year' : season === 'Fall' ? 'Autumn' : season;

export const itemDisplayName = (item: Pick<Item, 'name' | 'category'>): string =>
  item.name && item.name !== 'Piece' ? item.name : item.category;

export const plural = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`;
