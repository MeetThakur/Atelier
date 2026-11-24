import { createContext, useContext } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import { DEFAULT_CATEGORIES } from '../constants';
import type { Palette } from '../theme';

export const WardrobeCategories = createContext<readonly string[]>(DEFAULT_CATEGORIES);

export const useWardrobeCategories = () => useContext(WardrobeCategories);

type CategoryAppearance = {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bg: string;
};

export function categoryAppearance(category: string, c: Palette): CategoryAppearance {
  switch (category) {
    case 'Tops': return { icon: 'shirt-outline', color: c.catTops, bg: c.catTopsBg };
    case 'Bottoms': return { icon: 'layers-outline', color: c.catBottoms, bg: c.catBottomsBg };
    case 'Dresses': return { icon: 'sparkles-outline', color: c.catDresses, bg: c.catDressesBg };
    case 'Shoes': return { icon: 'footsteps-outline', color: c.catShoes, bg: c.catShoesBg };
    case 'Accessories': return { icon: 'glasses-outline', color: c.catAccessories, bg: c.catAccessoriesBg };
    default: {
      const tones = [
        { color: c.catTops, bg: c.catTopsBg },
        { color: c.catBottoms, bg: c.catBottomsBg },
        { color: c.catDresses, bg: c.catDressesBg },
        { color: c.catShoes, bg: c.catShoesBg },
        { color: c.catAccessories, bg: c.catAccessoriesBg },
      ];
      let hash = 0;
      for (let i = 0; i < category.length; i++) hash = (hash + category.charCodeAt(i)) % tones.length;
      return { icon: 'pricetag-outline', ...tones[hash] };
    }
  }
}
