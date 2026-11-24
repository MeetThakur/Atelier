import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppTab } from '../types';
import { useTheme, brutal, fonts, shapes, type Palette } from '../theme';

type Props = {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
};

const tabs = [
  { id: 'archive', label: 'Closet', icon: 'shirt' },
  { id: 'canvas', label: 'Studio', icon: 'color-palette' },
  { id: 'stats', label: 'Journal', icon: 'calendar' },
] as const;

export function BottomNavBar({ activeTab, onTabChange }: Props) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const styles = makeStyles(c);

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]} accessibilityRole="tablist">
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
            style={({ pressed }) => [styles.tab, selected && styles.selected, pressed && styles.pressed]}
          >
            {selected && <Ionicons name={icon} size={16} color="#111111" />}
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
      alignItems: 'center',
      justifyContent: 'space-around',
      backgroundColor: c.cardBg,
      borderTopWidth: brutal.border,
      borderColor: c.ink,
      paddingTop: 10,
      paddingHorizontal: 12,
    },
    tab: {
      minHeight: 44,
      minWidth: 88,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 14,
      borderRadius: shapes.lg,
      borderWidth: brutal.border,
      borderColor: 'transparent',
    },
    selected: { backgroundColor: c.lime, borderColor: c.ink },
    label: { fontFamily: fonts.bold, fontSize: 14.5, color: c.onSurfaceVariant },
    selectedLabel: { fontFamily: fonts.extraBold, color: '#111111' },
    pressed: { opacity: 0.6 },
  });
