import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { plural } from '../lib/format';
import { leadColor, lookToPlaced } from '../lib/outfits';
import { tonesFrom } from '../lib/tones';
import { useAtelier } from '../store/atelier';
import { space, useTheme, useThemeMode } from '../theme';
import type { SavedOutfit } from '../types';
import { Button } from '../ui/Button';
import { LookFlat } from '../ui/LookFlat';
import { Press } from '../ui/Press';
import { StatusVeil } from '../ui/StatusVeil';
import { Type } from '../ui/Type';

const GAP = 2;

export function LooksScreen({ onOpen, onCreate, onAdd }: { onOpen: (look: SavedOutfit) => void; onCreate: () => void; onAdd: () => void }) {
  const c = useTheme();
  const { isDark } = useThemeMode();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { looks, items, palettes, loaded } = useAtelier();
  const tile = (width - GAP) / 2;
  const height = tile * 1.42;

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <Animated.FlatList
        data={looks}
        numColumns={2}
        keyExtractor={(look) => look.id}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        initialNumToRender={6}
        ListHeaderComponent={(
          <View style={[styles.bar, { paddingTop: insets.top + 6 }]}>
            <View style={styles.title}>
              <Type variant="display">Looks</Type>
              {loaded && <Type variant="small" color={c.ink2} style={styles.count}>{looks.length}</Type>}
            </View>
            {items.length > 0 && looks.length > 0 && <Button label="New look" tone="soft" onPress={onCreate} style={styles.create} />}
          </View>
        )}
        ListEmptyComponent={loaded ? (
          <View style={styles.empty}>
            <Type variant="title">Keep the ones that work.</Type>
            <Type color={c.ink2} style={styles.emptyText}>
              {items.length > 0
                ? 'Save an outfit from Today, or lay one out piece by piece on the board.'
                : 'Add a few clothes first. Then the outfits you save will live here.'}
            </Type>
            <Button label={items.length > 0 ? 'Arrange a look' : 'Add pieces'} icon={items.length > 0 ? 'board' : 'plus'} onPress={items.length > 0 ? onCreate : onAdd} style={styles.emptyAction} />
          </View>
        ) : null}
        renderItem={({ item: look }) => {
          const placed = lookToPlaced(look, items);
          const tones = tonesFrom(leadColor(placed, palettes), isDark);
          return (
            <Press accessibilityLabel={`${look.name}, ${plural(placed.length, 'piece')}`} onPress={() => onOpen(look)} depth={0.98} style={{ width: tile }}>
              <View style={[styles.tile, { width: tile, height, backgroundColor: tones.stage }]}>
                <LookFlat placed={placed} width={tile * 0.84} height={height * 0.86} shadow="soft" />
              </View>
              <Type variant="small" numberOfLines={1} style={styles.caption}>{look.name}</Type>
            </Press>
          );
        }}
      />
      <StatusVeil />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', paddingLeft: space.gutter, paddingRight: space.gutter, paddingBottom: 16, minHeight: 64 },
  title: { flex: 1, flexDirection: 'row', alignItems: 'flex-start' },
  create: { minHeight: 46, paddingHorizontal: 20 },
  count: { marginLeft: 5, marginTop: 6 },
  tile: { alignItems: 'center', justifyContent: 'center' },
  caption: { paddingHorizontal: 12, paddingTop: 9, paddingBottom: 20 },
  empty: { paddingHorizontal: space.gutter, paddingTop: 24 },
  emptyText: { marginTop: 8, maxWidth: 320 },
  emptyAction: { alignSelf: 'flex-start', marginTop: 22 },
});
