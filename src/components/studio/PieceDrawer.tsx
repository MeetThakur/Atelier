import { useMemo, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme, brutal, fonts, shapes, type Palette } from '../../theme';
import type { Category, Item } from '../../types';
import { itemDisplayName } from '../../lib/format';
import { CategoryChips } from '../CategoryChips';
import { categoryAppearance } from '../../lib/categories';

type Props = {
  items: Item[];
  onAddPiece: (item: Item) => void;
};

export function PieceDrawer({ items, onAddPiece }: Props) {
  const c = useTheme();
  const styles = makeStyles(c);

  const [expanded, setExpanded] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<Category>('All');
  const filteredItems = useMemo(
    () => selectedCategory === 'All' ? items : items.filter((item) => item.category === selectedCategory),
    [items, selectedCategory],
  );

  if (items.length === 0) return null;

  return (
    <View style={styles.drawer}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => {
          void Haptics.selectionAsync();
          setExpanded(!expanded);
        }}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
      >
        <Text style={styles.title}>Your closet <Text style={styles.titleCount}>{filteredItems.length}</Text></Text>
        <Ionicons name={expanded ? 'chevron-down' : 'chevron-up'} size={18} color={c.onSurfaceVariant} />
      </Pressable>

      {expanded && (
        <>
          <View style={styles.categories}>
            <CategoryChips dense value={selectedCategory} onChange={setSelectedCategory} />
          </View>
          <FlatList
            horizontal
            data={filteredItems}
            keyExtractor={(item) => item.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tray}
            ListEmptyComponent={<Text style={styles.emptyLabel}>No pieces in this category</Text>}
            renderItem={({ item }) => (
              <Pressable
                accessibilityLabel={`Add ${itemDisplayName(item)} to canvas`}
                accessibilityRole="button"
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onAddPiece(item);
                }}
                style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
              >
                <View style={[styles.imageFrame, { backgroundColor: categoryAppearance(item.category, c).bg }]}>
                  <Image source={{ uri: item.image }} style={styles.image} resizeMode="contain" />
                </View>
                <View style={styles.addMark}>
                  <Ionicons name="add" size={14} color="#111111" />
                </View>
                <Text style={styles.name} numberOfLines={1}>{itemDisplayName(item)}</Text>
              </Pressable>
            )}
          />
        </>
      )}
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    drawer: { backgroundColor: c.surface },
    toggle: { minHeight: 38, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    title: { fontFamily: fonts.extraBold, fontSize: 17, letterSpacing: -0.4, color: c.onSurface },
    titleCount: { color: c.accent },
    categories: { marginHorizontal: 16 },
    tray: { gap: 10, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 8 },
    tile: { width: 68 },
    image: { width: '100%', height: 52, borderRadius: shapes.lg - 2 },
    imageFrame: { borderRadius: shapes.lg, borderWidth: brutal.border, borderColor: c.ink, padding: 4, overflow: 'hidden' },
    addMark: {
      position: 'absolute',
      right: 3,
      top: 3,
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: brutal.border,
      borderColor: '#111111',
      backgroundColor: c.lime,
      alignItems: 'center',
      justifyContent: 'center',
    },
    name: { fontFamily: fonts.bold, fontSize: 11, color: c.onSurface, marginTop: 5 },
    emptyLabel: { fontFamily: fonts.regular, fontSize: 13, color: c.onSurfaceVariant, paddingVertical: 15 },
    pressed: { opacity: 0.65 },
  });
