import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { THEME_STORAGE_KEY } from './constants';

export const fonts = {
  editorial: 'InstrumentSerif_400Regular',
  editorialItalic: 'InstrumentSerif_400Regular_Italic',
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
  displayMedium: 'Outfit_600SemiBold',
  displaySemiBold: 'Outfit_700Bold',
  displayBold: 'Outfit_700Bold',
  displayExtraBold: 'Outfit_800ExtraBold',
} as const;

export type Fonts = typeof fonts;

export const shapes = {
  xs: 2,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  xxl: 16,
  full: 9999,
} as const;

export type Shapes = typeof shapes;

export const light = {
  primary: '#171614',
  onPrimary: '#FDFBF7',
  primaryContainer: '#EFEBE3',
  onPrimaryContainer: '#171614',

  secondary: '#827B70',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#F3EFE9',
  onSecondaryContainer: '#2B2722',

  tertiary: '#C07550',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#FBECE5',
  onTertiaryContainer: '#5C2D18',

  gold: '#852E3B',
  onGold: '#FFF9F1',
  goldContainer: '#F2E2E1',

  accent: '#852E3B',
  onAccent: '#FFF9F1',
  accentContainer: '#F2E2E1',

  error: '#B83832',
  errorContainer: '#FCEBEA',
  onErrorContainer: '#54120E',

  surface: '#F8F4EB',
  onSurface: '#171614',
  surfaceVariant: '#EDE8E0',
  onSurfaceVariant: '#645C52',

  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#FFFFFF',
  surfaceContainer: '#FFFFFF',
  surfaceContainerHigh: '#F4EFE6',
  surfaceContainerHighest: '#EBE5DA',

  cardBg: '#FFFFFF',
  imageBg: '#EEE7DA',

  outline: '#C5B9AA',
  outlineVariant: '#DDD3C5',
  scrim: 'rgba(18, 16, 14, 0.48)',
  glass: 'rgba(255, 255, 255, 0.85)',

  // Haute Couture Category Color Tokens
  catTops: '#2D6A4F',
  catTopsBg: '#EAF4EF',
  catBottoms: '#BA4A38',
  catBottomsBg: '#FCEFEB',
  catDresses: '#6B4C76',
  catDressesBg: '#F3EDF5',
  catShoes: '#A2592B',
  catShoesBg: '#FBF1E8',
  catAccessories: '#B8860B',
  catAccessoriesBg: '#FBF5E6',

  // Season Palette Tokens
  seasonSpring: '#2D6A4F',
  seasonSpringBg: '#EAF4EF',
  seasonSummer: '#D4AF37',
  seasonSummerBg: '#FDF7E7',
  seasonFall: '#BA4A38',
  seasonFallBg: '#FCEFEB',
  seasonWinter: '#3A6B88',
  seasonWinterBg: '#EDF5FA',
} as const;

export const dark = {
  primary: '#F6F3EC',
  onPrimary: '#181515',
  primaryContainer: '#302726',
  onPrimaryContainer: '#F6F3EC',

  secondary: '#A39C92',
  onSecondary: '#181515',
  secondaryContainer: '#24201E',
  onSecondaryContainer: '#E8E3D8',

  tertiary: '#E28C77',
  onTertiary: '#181515',
  tertiaryContainer: '#351F19',
  onTertiaryContainer: '#FBECE5',

  gold: '#F2A6AC',
  onGold: '#261618',
  goldContainer: '#45282D',

  accent: '#F2A6AC',
  onAccent: '#261618',
  accentContainer: '#45282D',

  error: '#E87A74',
  errorContainer: '#401412',
  onErrorContainer: '#FCEBEA',

  surface: '#181515',
  onSurface: '#F6F3EC',
  surfaceVariant: '#211C1B',
  onSurfaceVariant: '#B5A99F',

  surfaceContainerLowest: '#100D0D',
  surfaceContainerLow: '#1D1817',
  surfaceContainer: '#221C1B',
  surfaceContainerHigh: '#2C2422',
  surfaceContainerHighest: '#362D2A',

  cardBg: '#241F1D',
  imageBg: '#272120',

  outline: '#574B46',
  outlineVariant: '#423733',
  scrim: 'rgba(0, 0, 0, 0.72)',
  glass: 'rgba(29, 24, 23, 0.85)',

  // Haute Couture Category Color Tokens (Dark)
  catTops: '#52B788',
  catTopsBg: '#132A20',
  catBottoms: '#E07A5F',
  catBottomsBg: '#2E1712',
  catDresses: '#B288C0',
  catDressesBg: '#26162B',
  catShoes: '#DE9B72',
  catShoesBg: '#2D1D13',
  catAccessories: '#E6C594',
  catAccessoriesBg: '#302615',

  // Season Palette Tokens (Dark)
  seasonSpring: '#52B788',
  seasonSpringBg: '#132A20',
  seasonSummer: '#E6C594',
  seasonSummerBg: '#342918',
  seasonFall: '#E07A5F',
  seasonFallBg: '#2E1712',
  seasonWinter: '#74B3CE',
  seasonWinterBg: '#14252E',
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
