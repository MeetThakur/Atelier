import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { THEME_STORAGE_KEY } from './constants';

export const fonts = {
  editorial: 'BricolageGrotesque_800ExtraBold',
  editorialItalic: 'BricolageGrotesque_800ExtraBold',
  regular: 'BricolageGrotesque_400Regular',
  medium: 'BricolageGrotesque_500Medium',
  semiBold: 'BricolageGrotesque_600SemiBold',
  bold: 'BricolageGrotesque_700Bold',
  extraBold: 'BricolageGrotesque_800ExtraBold',
  displayMedium: 'BricolageGrotesque_700Bold',
  displaySemiBold: 'BricolageGrotesque_800ExtraBold',
  displayBold: 'BricolageGrotesque_800ExtraBold',
  displayExtraBold: 'BricolageGrotesque_800ExtraBold',
  mono: 'BricolageGrotesque_600SemiBold',
  monoMedium: 'BricolageGrotesque_700Bold',
} as const;

export type Fonts = typeof fonts;

export const shapes = {
  xs: 4,
  sm: 8,
  md: 10,
  lg: 12,
  xl: 16,
  xxl: 22,
  full: 9999,
} as const;

export type Shapes = typeof shapes;

export const brutal = {
  border: 2,
  shadow: 4,
} as const;

export const light = {
  primary: '#111111',
  onPrimary: '#FFFFFF',
  primaryContainer: '#EDEDE6',
  onPrimaryContainer: '#111111',

  secondary: '#4A4A4A',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#EDEDE6',
  onSecondaryContainer: '#111111',

  tertiary: '#4C7DFF',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#C9DBFF',
  onTertiaryContainer: '#111111',

  lime: '#C6F432',
  onLime: '#111111',
  pink: '#FF7AB6',
  onPink: '#111111',
  ink: '#111111',
  shadow: '#111111',

  gold: '#111111',
  onGold: '#C6F432',
  goldContainer: '#ECFBC4',

  accent: '#FF5FA2',
  onAccent: '#111111',
  accentContainer: '#FFD0E4',

  error: '#D7263D',
  errorContainer: '#FFD6DA',
  onErrorContainer: '#4A0710',

  surface: '#F7F7F2',
  onSurface: '#111111',
  surfaceVariant: '#EDEDE6',
  onSurfaceVariant: '#4A4A4A',

  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#FFFFFF',
  surfaceContainer: '#FFFFFF',
  surfaceContainerHigh: '#F0F0EA',
  surfaceContainerHighest: '#E6E6DE',

  cardBg: '#FFFFFF',
  imageBg: '#EFEFE8',

  outline: '#111111',
  outlineVariant: '#D6D6CC',
  scrim: 'rgba(17, 17, 17, 0.55)',
  glass: 'rgba(255, 255, 255, 0.92)',

  catTops: '#F2B705',
  catTopsBg: '#FFE9A8',
  catBottoms: '#FF5FA2',
  catBottomsBg: '#FFD0E4',
  catDresses: '#4C7DFF',
  catDressesBg: '#C9DBFF',
  catShoes: '#6DBE1F',
  catShoesBg: '#D8F7B0',
  catAccessories: '#9B6BFF',
  catAccessoriesBg: '#E6D9FF',

  seasonSpring: '#6DBE1F',
  seasonSpringBg: '#D8F7B0',
  seasonSummer: '#F2B705',
  seasonSummerBg: '#FFE9A8',
  seasonFall: '#FF7A3D',
  seasonFallBg: '#FFDCC7',
  seasonWinter: '#4C7DFF',
  seasonWinterBg: '#C9DBFF',
} as const;

export const dark = {
  primary: '#F4F4EE',
  onPrimary: '#121212',
  primaryContainer: '#2A2A2A',
  onPrimaryContainer: '#F4F4EE',

  secondary: '#B5B5AD',
  onSecondary: '#121212',
  secondaryContainer: '#242424',
  onSecondaryContainer: '#F4F4EE',

  tertiary: '#8FB0FF',
  onTertiary: '#121212',
  tertiaryContainer: '#1F2A45',
  onTertiaryContainer: '#F4F4EE',

  lime: '#C6F432',
  onLime: '#111111',
  pink: '#FF7AB6',
  onPink: '#111111',
  ink: '#E9E9E1',
  shadow: '#3A3A35',

  gold: '#C6F432',
  onGold: '#111111',
  goldContainer: '#2C3510',

  accent: '#FF7AB6',
  onAccent: '#111111',
  accentContainer: '#3F1F2E',

  error: '#FF6B7D',
  errorContainer: '#45121A',
  onErrorContainer: '#FFD6DA',

  surface: '#111111',
  onSurface: '#F4F4EE',
  surfaceVariant: '#202020',
  onSurfaceVariant: '#B5B5AD',

  surfaceContainerLowest: '#0B0B0B',
  surfaceContainerLow: '#1D1D1B',
  surfaceContainer: '#1D1D1B',
  surfaceContainerHigh: '#262626',
  surfaceContainerHighest: '#303030',

  cardBg: '#1D1D1B',
  imageBg: '#262626',

  outline: '#E9E9E1',
  outlineVariant: '#3A3A3A',
  scrim: 'rgba(0, 0, 0, 0.72)',
  glass: 'rgba(28, 28, 28, 0.92)',

  catTops: '#FFD43B',
  catTopsBg: '#E2C76F',
  catBottoms: '#FF7AB6',
  catBottomsBg: '#E3A3C0',
  catDresses: '#8FB0FF',
  catDressesBg: '#9FB5E4',
  catShoes: '#B6EB5C',
  catShoesBg: '#AFD684',
  catAccessories: '#C2A6FF',
  catAccessoriesBg: '#BBA9E6',

  seasonSpring: '#B6EB5C',
  seasonSpringBg: '#AFD684',
  seasonSummer: '#FFD43B',
  seasonSummerBg: '#E2C76F',
  seasonFall: '#FF9A66',
  seasonFallBg: '#E3AC8C',
  seasonWinter: '#8FB0FF',
  seasonWinterBg: '#9FB5E4',
} as const;

export type Palette = { [K in keyof typeof light]: string };
export type ThemeMode = 'system' | 'light' | 'dark';

export const colors: Palette = light;

export const paletteFor = (scheme: string | null | undefined): Palette =>
  scheme === 'dark' ? dark : light;

type ThemeContextValue = {
  palette: Palette;
  mode: ThemeMode;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  palette: light,
  mode: 'light',
  isDark: false,
  setMode: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('light');
  const [resolved, setResolved] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          setModeState(saved);
        }
      })
      .catch(() => {})
      .finally(() => setResolved(true));
  }, []);

  const setMode = (newMode: ThemeMode) => {
    setModeState(newMode);
    AsyncStorage.setItem(THEME_STORAGE_KEY, newMode).catch(() => {});
  };

  const isDark = mode === 'system' ? systemScheme === 'dark' : mode === 'dark';
  const palette = isDark ? dark : light;

  const toggleTheme = () => {
    setMode(isDark ? 'light' : 'dark');
  };

  if (!resolved) return null;

  return (
    <ThemeContext.Provider value={{ palette, mode, isDark, setMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = (): Palette => {
  const ctx = useContext(ThemeContext);
  const systemScheme = useColorScheme();
  return ctx ? ctx.palette : paletteFor(systemScheme);
};

export const useThemeMode = () => useContext(ThemeContext);
