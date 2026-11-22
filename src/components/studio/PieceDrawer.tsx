import { useMemo, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme, fonts, type Palette } from '../../theme';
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
        <Text style={styles.title}>Wardrobe tray</Text>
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
                  <Ionicons name="add" size={14} color={c.onAccent} />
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
    drawer: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.outline, backgroundColor: c.surface },
    toggle: { minHeight: 44, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    title: { fontFamily: fonts.semiBold, fontSize: 14, color: c.onSurface },
    categories: { marginHorizontal: 20, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.outline },
    tray: { gap: 10, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 9 },
    tile: { width: 73 },
    image: { width: '100%', height: 61, backgroundColor: c.imageBg },
    addMark: {
      position: 'absolute',
      right: 3,
      top: 3,
      width: 19,
      height: 19,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    name: { fontFamily: fonts.medium, fontSize: 10, color: c.onSurface, marginTop: 3 },
    emptyLabel: { fontFamily: fonts.regular, fontSize: 13, color: c.onSurfaceVariant, paddingVertical: 15 },
    pressed: { opacity: 0.65 },
  });
