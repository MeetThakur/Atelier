import { useMemo, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme, fonts, shapes, type Palette } from '../../theme';
import type { Category, Item } from '../../types';
import { itemDisplayName } from '../../lib/format';
import { CategoryChips } from '../CategoryChips';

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
        <View style={styles.titleRow}>
          <View style={styles.thread} />
          <Text style={styles.title}>THE RAIL — {filteredItems.length}</Text>
        </View>
        <Ionicons name={expanded ? 'chevron-down' : 'chevron-up'} size={18} color={c.onSurfaceVariant} />
      </Pressable>

      {expanded && (
        <>
          <View style={styles.categories}>
            <CategoryChips value={selectedCategory} onChange={setSelectedCategory} />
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
                <Image source={{ uri: item.image }} style={styles.image} resizeMode="contain" />
                <View style={styles.addMark}>
                  <Ionicons name="add" size={13} color={c.onPrimary} />
                </View>
                <Text style={styles.name} numberOfLines={1}>{itemDisplayName(item).toUpperCase()}</Text>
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
    drawer: { borderTopWidth: 1, borderColor: c.onSurface, backgroundColor: c.surface },
    toggle: { minHeight: 44, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    thread: { width: 14, height: 2, backgroundColor: c.accent },
    title: { fontFamily: fonts.monoMedium, fontSize: 10.5, letterSpacing: 1.6, color: c.onSurface },
    categories: { marginHorizontal: 20 },
    tray: { gap: 10, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 9 },
    tile: { width: 66 },
    image: { width: '100%', height: 72, backgroundColor: c.imageBg, borderRadius: shapes.sm },
    addMark: {
      position: 'absolute',
      right: 3,
      top: 3,
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: c.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    name: { fontFamily: fonts.mono, fontSize: 8.5, letterSpacing: 0.4, color: c.onSurfaceVariant, marginTop: 5 },
    emptyLabel: { fontFamily: fonts.regular, fontSize: 13, color: c.onSurfaceVariant, paddingVertical: 15 },
    pressed: { opacity: 0.65 },
  });
