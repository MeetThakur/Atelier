import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { THEME_STORAGE_KEY } from './constants';

export const fontAssets = {
  'AtelierSans-Regular': require('../assets/fonts/AtelierSans-Regular.ttf'),
  'AtelierSans-Medium': require('../assets/fonts/AtelierSans-Medium.ttf'),
  'AtelierSans-SemiBold': require('../assets/fonts/AtelierSans-SemiBold.ttf'),
  'AtelierDisplay-Medium': require('../assets/fonts/AtelierDisplay-Medium.ttf'),
  'AtelierDisplay-SemiBold': require('../assets/fonts/AtelierDisplay-SemiBold.ttf'),
};

export const fonts = {
  regular: 'AtelierSans-Regular',
  medium: 'AtelierSans-Medium',
  semiBold: 'AtelierSans-SemiBold',
  display: 'AtelierDisplay-SemiBold',
  displayMedium: 'AtelierDisplay-Medium',
} as const;

export const space = { gutter: 20, bar: 60 } as const;

export const light = {
  bg: '#FFFFFF',
  surface: '#F3F3F2',
  sunken: '#E8E8E6',
  ink: '#141414',
  ink2: '#5C5C5A',
  ink3: '#8C8C89',
  line: '#E4E4E1',
  onInk: '#FFFFFF',
  bar: '#141414',
  barInk: '#A9A9A6',
  barActive: '#FFFFFF',
  onBarActive: '#141414',
  danger: '#BC2A1C',
  scrim: 'rgba(15,15,15,0.42)',
};

export type Palette = typeof light;

export const dark: Palette = {
  bg: '#0F0F0F',
  surface: '#1C1C1B',
  sunken: '#2A2A29',
  ink: '#F6F6F4',
  ink2: '#AEAEAA',
  ink3: '#7C7C79',
  line: '#2B2B2A',
  onInk: '#141414',
  bar: '#2A2A29',
  barInk: '#AEAEAA',
  barActive: '#F6F6F4',
  onBarActive: '#141414',
  danger: '#FF7A6B',
  scrim: 'rgba(0,0,0,0.6)',
};

export type ThemeMode = 'system' | 'light' | 'dark';

type ThemeContextValue = { palette: Palette; mode: ThemeMode; isDark: boolean; setMode: (mode: ThemeMode) => void };

const ThemeContext = createContext<ThemeContextValue>({ palette: light, mode: 'system', isDark: false, setMode: () => {} });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [resolved, setResolved] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark' || saved === 'system') setModeState(saved);
      })
      .catch(() => {})
      .finally(() => setResolved(true));
  }, []);

  const isDark = mode === 'system' ? systemScheme === 'dark' : mode === 'dark';
  const value = useMemo<ThemeContextValue>(() => ({
    palette: isDark ? dark : light,
    mode,
    isDark,
    setMode: (next) => {
      setModeState(next);
      AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
    },
  }), [isDark, mode]);

  if (!resolved) return null;
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = (): Palette => useContext(ThemeContext).palette;
export const useThemeMode = () => useContext(ThemeContext);
