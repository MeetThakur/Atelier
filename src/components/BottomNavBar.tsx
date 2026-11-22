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
  { id: 'archive', label: 'Archive', icon: 'albums-outline' },
  { id: 'canvas', label: 'Studio', icon: 'cut-outline' },
  { id: 'stats', label: 'Stats', icon: 'calendar-outline' },
] as const;

export function BottomNavBar({ activeTab, onTabChange }: Props) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const styles = makeStyles(c);

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 6) }]} accessibilityRole="tablist">
      {tabs.map(({ id, label, icon }) => {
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
            {selected && <View style={styles.marker} />}
            <Ionicons name={icon} size={20} color={selected ? c.accent : c.onSurfaceVariant} />
            <Text style={[styles.label, selected && styles.selectedLabel]}>{label}</Text>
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
      borderColor: c.outline,
    },
    tab: {
      flex: 1,
      minHeight: 54,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      paddingVertical: 7,
    },
    marker: { position: 'absolute', top: 0, width: 24, height: 2, backgroundColor: c.accent },
    label: { fontFamily: fonts.medium, fontSize: 11, color: c.onSurfaceVariant },
    selectedLabel: { fontFamily: fonts.bold, color: c.accent },
    pressed: { opacity: 0.6 },
  });
