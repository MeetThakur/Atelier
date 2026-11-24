import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useWardrobeCategories } from '../lib/categories';
import type { Category } from '../types';
import { useTheme, fonts, shapes, type Palette } from '../theme';

type Props = {
  value: Category;
  onChange: (category: Category) => void;
  counts?: Record<string, number>;
};

export function CategoryChips({ value, onChange, counts }: Props) {
  const c = useTheme();
  const styles = makeStyles(c);
  const categories = useWardrobeCategories();

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {['All', ...categories].map((category) => {
        const selected = category === value;
        const count = counts?.[category];
        return (
          <Pressable
            key={category}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={count === undefined ? category : `${category}, ${count}`}
            onPress={() => {
              if (selected) return;
              void Haptics.selectionAsync();
              onChange(category);
            }}
            style={({ pressed }) => [styles.option, selected && styles.selected, pressed && styles.pressed]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>{category.toUpperCase()}</Text>
            {count !== undefined && (
              <Text style={[styles.count, selected && styles.selectedCount]}>{String(count).padStart(2, '0')}</Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    row: { gap: 6, minHeight: 44, alignItems: 'center', paddingVertical: 6 },
    option: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 3,
      minHeight: 32,
      paddingHorizontal: 11,
      paddingTop: 9,
      borderRadius: shapes.sm,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.outline,
    },
    selected: { backgroundColor: c.primary, borderColor: c.primary },
    label: { fontFamily: fonts.monoMedium, fontSize: 11, letterSpacing: 1.1, color: c.onSurface },
    selectedLabel: { color: c.onPrimary },
    count: { fontFamily: fonts.mono, fontSize: 8, color: c.onSurfaceVariant, marginTop: -2 },
    selectedCount: { color: c.accent },
    pressed: { opacity: 0.6 },
  });
