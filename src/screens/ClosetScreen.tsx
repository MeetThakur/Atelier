import { memo, useCallback, useMemo, useRef } from 'react';
import { ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { seasons } from '../constants';
import { formatSeason, itemDisplayName, plural } from '../lib/format';
import { COLOR_NAMES, colorName, colorOrder, type ColorName } from '../lib/palette';
import { tonesFrom } from '../lib/tones';
import { Field, type Rect } from '../overlays/PieceDetail';
import { useAtelier } from '../store/atelier';
import { fonts, space, useTheme, useThemeMode } from '../theme';
import type { Item, Season, SortMode } from '../types';
import { Button, Chip, IconButton } from '../ui/Button';
import { Garment } from '../ui/Garment';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { Sheet } from '../ui/Sheet';
import { StatusVeil } from '../ui/StatusVeil';
import { Type } from '../ui/Type';

const SORTS: { id: SortMode; label: string }[] = [
  { id: 'newest', label: 'Newest' },
  { id: 'color', label: 'Colour' },
  { id: 'mostWorn', label: 'Most worn' },
  { id: 'leastWorn', label: 'Least worn' },
  { id: 'name', label: 'Name' },
  { id: 'random', label: 'Surprise me' },
];

export type ClosetView = {
  category: string | null;
  color: ColorName | null;
  season: Season | null;
  favorites: boolean;
  sort: SortMode;
  seed: number;
  columns: 2 | 3;
  query: string | null;
};

export const FRESH_VIEW: ClosetView = { category: null, color: null, season: null, favorites: false, sort: 'newest', seed: 1, columns: 2, query: null };

type Props = {
  view: ClosetView;
  onView: (change: Partial<ClosetView>) => void;
  onOpenPiece: (item: Item, from: Rect | null) => void;
  onSort: () => void;
  onAdd: () => void;
};

const GAP = 2;

const scatter = (id: string, seed: number) => {
  let hash = seed * 7919;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 1000003;
  return hash;
};

export function ClosetScreen({ view, onView, onOpenPiece, onSort, onAdd }: Props) {
  const c = useTheme();
  const { isDark } = useThemeMode();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { items, categories, palettes, wears, loaded } = useAtelier();

  const { category, color, season, favorites, sort, seed, columns } = view;
  const query = view.query ?? '';
  const searching = view.query !== null;

  const activeCategory = category && categories.includes(category) ? category : null;

  const spectrum = useMemo(() => {
    const pool = activeCategory ? items.filter((item) => item.category === activeCategory) : items;
    const found = new Map<ColorName, { hex: string; count: number }>();
    for (const item of pool) {
      const main = palettes[item.image]?.main;
      if (!main) continue;
      const name = colorName(main);
      const entry = found.get(name);
      found.set(name, { hex: entry?.hex ?? main, count: (entry?.count ?? 0) + 1 });
    }
    return COLOR_NAMES.flatMap((name) => {
      const entry = found.get(name);
      return entry ? [{ name, ...entry }] : [];
    });
  }, [items, palettes, activeCategory]);
  const activeColor = color && spectrum.some((entry) => entry.name === color) ? color : null;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hue = (item: Item) => palettes[item.image]?.main;
    const list = items.filter((item) => {
      const main = hue(item);
      const words = `${item.name} ${item.category} ${formatSeason(item.season)} ${main ? colorName(main) : ''}`.toLowerCase();
      return (!activeCategory || item.category === activeCategory)
        && (!activeColor || (main !== undefined && colorName(main) === activeColor))
        && (!season || (item.season ?? 'All-Season') === season)
        && (!favorites || item.favorite)
        && (!q || q.split(/\s+/).every((word) => words.includes(word)));
    });
    if (sort === 'newest') return list;
    const by: Record<Exclude<SortMode, 'newest'>, (a: Item, b: Item) => number> = {
      color: (a, b) => colorOrder(hue(a) ?? '#888888') - colorOrder(hue(b) ?? '#888888'),
      mostWorn: (a, b) => wears[b.id] - wears[a.id],
      leastWorn: (a, b) => wears[a.id] - wears[b.id],
      name: (a, b) => itemDisplayName(a).localeCompare(itemDisplayName(b)),
      random: (a, b) => scatter(a.id, seed) - scatter(b.id, seed),
    };
    return list.sort(by[sort]);
  }, [items, palettes, wears, activeCategory, activeColor, season, favorites, query, sort, seed]);

  const filtered = Boolean(activeCategory || activeColor || season || favorites || query.trim());
  const reset = () => {
    onView({ category: null, color: null, season: null, favorites: false, query: searching ? '' : null });
  };

  const tileWidth = (width - GAP * (columns - 1)) / columns;
  const open = useCallback((item: Item, rect: Rect | null) => onOpenPiece(item, rect), [onOpenPiece]);

  const header = (
    <View style={{ paddingTop: insets.top + 6 }}>
      <View style={styles.bar}>
        <View style={styles.title}>
          <Type variant="display">Closet</Type>
          {loaded && <Type variant="small" color={c.ink2} style={styles.count}>{items.length}</Type>}
        </View>
        <IconButton icon="search" label={searching ? 'Close search' : 'Search'} selected={searching} onPress={() => onView({ query: searching ? null : '' })} />
        <IconButton icon={columns === 2 ? 'grid3' : 'grid2'} label={columns === 2 ? 'Show smaller pieces' : 'Show larger pieces'} onPress={() => { void Haptics.selectionAsync(); onView({ columns: columns === 2 ? 3 : 2 }); }} />
        <IconButton icon="adjust" label="Sort and filter" selected={Boolean(season || favorites || sort !== 'newest')} background={season || favorites || sort !== 'newest' ? c.surface : undefined} onPress={onSort} style={styles.last} />
      </View>

      {searching && (
        <Animated.View entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)} style={[styles.search, { backgroundColor: c.surface }]}>
          <Icon name="search" size={19} color={c.ink2} />
          <TextInput
            autoFocus
            value={query}
            onChangeText={(text) => onView({ query: text })}
            placeholder="Try “blue shirt” or “winter”"
            placeholderTextColor={c.ink2}
            selectionColor={c.ink}
            cursorColor={c.ink}
            returnKeyType="search"
            accessibilityLabel="Search your closet"
            style={[styles.input, { color: c.ink }]}
          />
        </Animated.View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {[null, ...categories].map((name) => {
          const selected = name === activeCategory;
          const count = name ? items.filter((item) => item.category === name).length : items.length;
          if (name && count === 0 && !selected) return null;
          return (
            <Press key={name ?? 'all'} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={`${name ?? 'Everything'}, ${plural(count, 'piece')}`} onPress={() => { void Haptics.selectionAsync(); onView({ category: name }); }} style={styles.tab}>
              <Type variant="heading" color={selected ? c.ink : c.ink3}>{name ?? 'All'}</Type>
            </Press>
          );
        })}
      </ScrollView>

      {spectrum.length > 1 && (
        <View style={styles.spectrum} accessibilityRole="radiogroup" accessibilityLabel="Filter by colour">
          {spectrum.map((entry) => {
            const selected = activeColor === entry.name;
            return (
              <Animated.View key={entry.name} layout={LinearTransition.duration(260).reduceMotion(ReduceMotion.System)} style={{ flexGrow: selected ? entry.count + 4 : entry.count, flexBasis: 18 }}>
                <Press
                  accessibilityRole="radio"
                  accessibilityLabel={`${entry.name}, ${plural(entry.count, 'piece')}`}
                  accessibilityState={{ checked: selected }}
                  onPress={() => { void Haptics.selectionAsync(); onView({ color: selected ? null : entry.name }); }}
                  hitSlop={{ top: 10, bottom: 10 }}
                  depth={0.9}
                  style={[styles.band, { backgroundColor: entry.hex, height: 30, opacity: activeColor && !selected ? 0.28 : 1, borderColor: c.line }]}
                />
              </Animated.View>
            );
          })}
        </View>
      )}

      {filtered && (
        <View style={styles.result}>
          <Type variant="label" color={c.ink2}>{plural(visible.length, 'piece')}{activeColor ? ` in ${activeColor.toLowerCase()}` : ''}</Type>
          <Press accessibilityLabel="Clear filters" onPress={reset} hitSlop={12}><Type variant="label" style={styles.underline}>Clear</Type></Press>
        </View>
      )}
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <Animated.FlatList
        key={columns}
        data={visible}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        columnWrapperStyle={{ gap: GAP }}
        initialNumToRender={8}
        renderItem={({ item }) => (
          <Tile item={item} width={tileWidth} compact={columns === 3} tint={tonesFrom(palettes[item.image]?.main, isDark).tile} cutout={palettes[item.image]?.cutout ?? true} onOpen={open} />
        )}
        ListEmptyComponent={loaded ? (
          items.length === 0 ? (
            <View style={styles.empty}>
              <Type variant="title">Nothing hanging here yet.</Type>
              <Type color={c.ink2} style={styles.emptyText}>Add what you wore this week. Five or six pieces is enough to start putting outfits together.</Type>
              <Button label="Add pieces" icon="plus" onPress={onAdd} style={styles.emptyAction} />
            </View>
          ) : (
            <View style={styles.empty}>
              <Type variant="title">No match.</Type>
              <Type color={c.ink2} style={styles.emptyText}>Nothing in your closet fits all of those at once.</Type>
              <Button label="Clear filters" tone="soft" onPress={reset} style={styles.emptyAction} />
            </View>
          )
        ) : null}
      />

      <StatusVeil />
    </View>
  );
}

export function ClosetFilters({ view, onView, onClose }: Pick<Props, 'view' | 'onView'> & { onClose: () => void }) {
  const { season, favorites, sort, seed } = view;
  return (
    <Sheet title="Sort and filter" onClose={onClose}>
      <Field label="Sort by">
        <View style={styles.wrap}>
          {SORTS.map((option) => (
            <Chip key={option.id} label={option.label} selected={sort === option.id} onPress={() => { void Haptics.selectionAsync(); onView({ sort: option.id, seed: option.id === 'random' ? seed + 1 : seed }); }} />
          ))}
        </View>
      </Field>
      <Field label="Season">
        <View style={styles.wrap}>
          <Chip label="Any" selected={season === null} onPress={() => onView({ season: null })} />
          {seasons.map((option) => (
            <Chip key={option} label={formatSeason(option)} selected={season === option} onPress={() => { void Haptics.selectionAsync(); onView({ season: option }); }} />
          ))}
        </View>
      </Field>
      <Field label="Show">
        <View style={styles.wrap}>
          <Chip role="checkbox" label="Favourites only" selected={favorites} onPress={() => { void Haptics.selectionAsync(); onView({ favorites: !favorites }); }} />
        </View>
      </Field>
    </Sheet>
  );
}

type TileProps = { item: Item; width: number; compact: boolean; tint: string; cutout: boolean; onOpen: (item: Item, rect: Rect | null) => void };

const Tile = memo(function Tile({ item, width, compact, tint, cutout, onOpen }: TileProps) {
  const c = useTheme();
  const frame = useRef<View>(null);
  const height = width * 1.26;

  const open = () => {
    if (!frame.current) return onOpen(item, null);
    frame.current.measureInWindow((x, y, w, h) => onOpen(item, w > 0 ? { x, y, width: w, height: h } : null));
  };

  return (
    <Press accessibilityLabel={`${itemDisplayName(item)}${item.favorite ? ', favourite' : ''}`} onPress={open} depth={0.98} style={{ width, marginBottom: compact ? GAP : 0 }}>
      <View ref={frame} collapsable={false} style={[styles.tile, { width, height, backgroundColor: tint }]}>
        <Garment uri={item.image} fit={cutout ? 'contain' : 'cover'} style={cutout ? { width: width * 0.8, height: height * 0.84 } : { width, height }} />
        {item.favorite && <View style={styles.heart}><Icon name="heart" size={compact ? 14 : 17} color={c.ink} filled /></View>}
      </View>
      {!compact && <Type variant="small" numberOfLines={1} style={styles.caption}>{itemDisplayName(item)}</Type>}
    </Press>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', paddingLeft: space.gutter, paddingRight: space.gutter - 12 },
  title: { flex: 1, flexDirection: 'row', alignItems: 'flex-start' },
  count: { marginLeft: 5, marginTop: 6 },
  last: { marginLeft: 0 },
  search: { marginHorizontal: space.gutter, marginTop: 10, minHeight: 50, borderRadius: 25, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, fontFamily: fonts.medium, fontSize: 16, paddingVertical: 10 },
  tabs: { paddingHorizontal: space.gutter, gap: 18, paddingTop: 10 },
  tab: { minHeight: 48, justifyContent: 'center' },
  spectrum: { flexDirection: 'row', marginHorizontal: space.gutter, marginTop: 4, marginBottom: 18 },
  band: { borderWidth: StyleSheet.hairlineWidth },
  result: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.gutter, paddingBottom: 14 },
  underline: { textDecorationLine: 'underline' },
  tile: { alignItems: 'center', justifyContent: 'center' },
  heart: { position: 'absolute', right: 12, top: 12 },
  caption: { paddingHorizontal: 12, paddingTop: 9, paddingBottom: 20 },
  empty: { paddingHorizontal: space.gutter, paddingTop: 40 },
  emptyText: { marginTop: 8, maxWidth: 320 },
  emptyAction: { alignSelf: 'flex-start', marginTop: 22 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
