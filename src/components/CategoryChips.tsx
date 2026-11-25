import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useWardrobeCategories } from '../lib/categories';
import type { Category } from '../types';
import { useTheme, brutal, fonts, shapes, type Palette } from '../theme';

type Props = {
  value: Category;
  onChange: (category: Category) => void;
  counts?: Record<string, number>;
  dense?: boolean;
};

export function CategoryChips({ value, onChange, counts, dense }: Props) {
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
            style={({ pressed }) => [styles.option, dense && styles.dense, selected && styles.selected, pressed && styles.pressed]}
          >
            <Text style={[styles.label, dense && styles.denseLabel, selected && styles.selectedLabel]}>{category}</Text>
            {count !== undefined && (
              <Text style={[styles.count, selected && styles.selectedCount]}>{count}</Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    row: { gap: 8, alignItems: 'center', paddingVertical: 4, paddingRight: 4 },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 40,
      paddingHorizontal: 14,
      borderRadius: shapes.md,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.cardBg,
    },
    dense: { height: 34, paddingHorizontal: 12 },
    denseLabel: { fontSize: 13 },
    selected: { backgroundColor: c.ink },
    label: { fontFamily: fonts.bold, fontSize: 14, color: c.onSurface },
    selectedLabel: { color: c.surface },
    count: { fontFamily: fonts.semiBold, fontSize: 12, color: c.onSurfaceVariant },
    selectedCount: { color: c.surface, opacity: 0.7 },
    pressed: { opacity: 0.7 },
  });
