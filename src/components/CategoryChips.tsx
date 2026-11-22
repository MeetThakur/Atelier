import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useWardrobeCategories } from '../lib/categories';
import type { Category } from '../types';
import { useTheme, fonts, type Palette } from '../theme';

type Props = {
  value: Category;
  onChange: (category: Category) => void;
};

export function CategoryChips({ value, onChange }: Props) {
  const c = useTheme();
  const styles = makeStyles(c);
  const categories = useWardrobeCategories();

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {['All', ...categories].map((category) => {
        const selected = category === value;
        return (
          <Pressable
            key={category}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              void Haptics.selectionAsync();
              onChange(category);
            }}
            style={({ pressed }) => [styles.option, selected && styles.selected, pressed && styles.pressed]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>{category}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    row: { gap: 14, minHeight: 44, alignItems: 'stretch' },
    option: {
      justifyContent: 'center',
      borderBottomWidth: 2,
      borderColor: 'transparent',
      paddingHorizontal: 2,
    },
    selected: { borderColor: c.accent },
    label: { fontFamily: fonts.medium, fontSize: 13, color: c.onSurfaceVariant },
    selectedLabel: { fontFamily: fonts.bold, color: c.accent },
    pressed: { opacity: 0.65 },
  });
