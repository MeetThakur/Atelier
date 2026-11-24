import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppTab } from '../types';
import { useTheme, fonts, type Palette } from '../theme';

type Props = {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
};

const tabs = [
  { id: 'archive', label: 'Archive', icon: 'shirt-outline', activeIcon: 'shirt' },
  { id: 'canvas', label: 'Studio', icon: 'cut-outline', activeIcon: 'cut' },
  { id: 'stats', label: 'Journal', icon: 'book-outline', activeIcon: 'book' },
] as const;

export function BottomNavBar({ activeTab, onTabChange }: Props) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const styles = makeStyles(c);

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 6) }]} accessibilityRole="tablist">
      {tabs.map(({ id, label, icon, activeIcon }) => {
        const selected = activeTab === id;
        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              void Haptics.selectionAsync();
              onTabChange(id);
            }}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
          >
            <Ionicons name={selected ? activeIcon : icon} size={20} color={selected ? c.onSurface : c.onSurfaceVariant} />
            <Text style={[styles.label, selected && styles.selectedLabel]}>{label.toUpperCase()}</Text>
            <View style={[styles.marker, selected && styles.markerActive]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      backgroundColor: c.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: c.onSurface,
      paddingTop: 4,
    },
    tab: {
      flex: 1,
      minHeight: 56,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      paddingVertical: 6,
    },
    marker: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'transparent' },
    markerActive: { backgroundColor: c.accent },
    label: { fontFamily: fonts.monoMedium, fontSize: 9.5, letterSpacing: 1.3, color: c.onSurfaceVariant },
    selectedLabel: { color: c.onSurface },
    pressed: { opacity: 0.6 },
  });
