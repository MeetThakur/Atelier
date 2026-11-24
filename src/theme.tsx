import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { THEME_STORAGE_KEY } from './constants';

export const fonts = {
  editorial: 'InstrumentSerif_400Regular',
  editorialItalic: 'InstrumentSerif_400Regular_Italic',
  regular: 'DMSans_400Regular',
  medium: 'DMSans_500Medium',
  semiBold: 'DMSans_600SemiBold',
  bold: 'DMSans_700Bold',
  extraBold: 'DMSans_800ExtraBold',
  displayMedium: 'DMSans_600SemiBold',
  displaySemiBold: 'DMSans_600SemiBold',
  displayBold: 'DMSans_700Bold',
  displayExtraBold: 'DMSans_800ExtraBold',
  mono: 'DMMono_400Regular',
  monoMedium: 'DMMono_500Medium',
} as const;

export type Fonts = typeof fonts;

export const shapes = {
  xs: 2,
  sm: 3,
  md: 4,
  lg: 6,
  xl: 10,
  xxl: 18,
  full: 9999,
} as const;

export type Shapes = typeof shapes;

export const light = {
  primary: '#191816',
  onPrimary: '#F6F2EA',
  primaryContainer: '#E4DDD0',
  onPrimaryContainer: '#191816',

  secondary: '#7A7266',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#EAE4D9',
  onSecondaryContainer: '#2A2722',

  tertiary: '#9C6B2E',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#F1E5D0',
  onTertiaryContainer: '#4A3212',

  gold: '#9C6B2E',
  onGold: '#FBF6EC',
  goldContainer: '#F1E5D0',

  accent: '#C4432B',
  onAccent: '#FFF8F2',
  accentContainer: '#F6E0D6',

  error: '#B3261E',
  errorContainer: '#F9E2DE',
  onErrorContainer: '#4F0F0A',

  surface: '#F1ECE2',
  onSurface: '#191816',
  surfaceVariant: '#E8E1D5',
  onSurfaceVariant: '#6E675C',

  surfaceContainerLowest: '#FCFAF6',
  surfaceContainerLow: '#F8F5EE',
  surfaceContainer: '#F8F5EE',
  surfaceContainerHigh: '#ECE6DB',
  surfaceContainerHighest: '#E3DCCF',

  cardBg: '#F8F5EE',
  imageBg: '#E7E0D3',

  outline: '#C9BFAE',
  outlineVariant: '#DDD5C7',
  scrim: 'rgba(25, 24, 22, 0.5)',
  glass: 'rgba(248, 245, 238, 0.9)',

  catTops: '#34507A',
  catTopsBg: '#E2E7EF',
  catBottoms: '#7A5A2E',
  catBottomsBg: '#EFE6D6',
  catDresses: '#8E3B4F',
  catDressesBg: '#F2E0E3',
  catShoes: '#4E5B3A',
  catShoesBg: '#E5E9D8',
  catAccessories: '#A0741C',
  catAccessoriesBg: '#F3E8CF',

  seasonSpring: '#5B7A3A',
  seasonSpringBg: '#E6ECDA',
  seasonSummer: '#B5841A',
  seasonSummerBg: '#F5EBD1',
  seasonFall: '#B04A2A',
  seasonFallBg: '#F4DFD5',
  seasonWinter: '#3E5F82',
  seasonWinterBg: '#E0E7EF',
} as const;

export const dark = {
  primary: '#EFE9DD',
  onPrimary: '#151413',
  primaryContainer: '#2E2B27',
  onPrimaryContainer: '#EFE9DD',

  secondary: '#A39B8E',
  onSecondary: '#151413',
  secondaryContainer: '#23211E',
  onSecondaryContainer: '#E6E0D4',

  tertiary: '#D9A65A',
  onTertiary: '#1C150A',
  tertiaryContainer: '#33281A',
  onTertiaryContainer: '#F3E3C6',

  gold: '#D9A65A',
  onGold: '#1C150A',
  goldContainer: '#33281A',

  accent: '#EE6A4E',
  onAccent: '#1D0D08',
  accentContainer: '#3A1E16',

  error: '#F08A7E',
  errorContainer: '#3D1511',
  onErrorContainer: '#F9E2DE',

  surface: '#141312',
  onSurface: '#EFE9DD',
  surfaceVariant: '#1D1B19',
  onSurfaceVariant: '#A39B8E',

  surfaceContainerLowest: '#0E0D0C',
  surfaceContainerLow: '#1B1A18',
  surfaceContainer: '#1F1D1B',
  surfaceContainerHigh: '#272522',
  surfaceContainerHighest: '#302D29',

  cardBg: '#1B1A18',
  imageBg: '#211F1C',

  outline: '#3D3934',
  outlineVariant: '#2D2A26',
  scrim: 'rgba(0, 0, 0, 0.7)',
  glass: 'rgba(27, 26, 24, 0.9)',

  catTops: '#8EA8D2',
  catTopsBg: '#18202C',
  catBottoms: '#D2AB72',
  catBottomsBg: '#2A2114',
  catDresses: '#DB8EA0',
  catDressesBg: '#2C171C',
  catShoes: '#A9B98A',
  catShoesBg: '#1D2217',
  catAccessories: '#E2B652',
  catAccessoriesBg: '#2E2510',

  seasonSpring: '#A9C383',
  seasonSpringBg: '#1D2416',
  seasonSummer: '#E2B652',
  seasonSummerBg: '#2E2510',
  seasonFall: '#EE8A66',
  seasonFallBg: '#2F1A12',
  seasonWinter: '#8EB0D6',
  seasonWinterBg: '#17202B',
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
