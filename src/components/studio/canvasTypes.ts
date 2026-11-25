import type { Item } from '../../types';

export type CanvasBackdrop =
  | 'match'
  | 'silk'
  | 'linen'
  | 'sage'
  | 'terracotta'
  | 'plum'
  | 'azure'
  | 'noir'
  | 'grid';

export type BackdropOption = {
  id: CanvasBackdrop;
  label: string;
  bgLight: string;
  bgDark: string;
};

export type CanvasPieceData = {
  instanceId: string;
  item: Item;
  scale: number;
  zIndex: number;
  x: number;
  y: number;
};
