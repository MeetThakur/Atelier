import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeOut, ReduceMotion, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { dayAndMonth, parseKey, weekday } from '../lib/dates';
import { itemDisplayName, plural } from '../lib/format';
import { leadColor, lookToPlaced } from '../lib/outfits';
import { tonesFrom } from '../lib/tones';
import { useAtelier } from '../store/atelier';
import { space, useTheme, useThemeMode } from '../theme';
import type { Item } from '../types';
import { Button, IconButton } from '../ui/Button';
import { Garment } from '../ui/Garment';
import { Icon } from '../ui/Icon';
import { LookFlat } from '../ui/LookFlat';
import { Press } from '../ui/Press';
import { showToast } from '../ui/Toast';
import { Type } from '../ui/Type';
import { useBack } from '../ui/useBack';
import { useToday } from '../ui/useToday';

export function LogDay({ day, onClose }: { day: string; onClose: () => void }) {
  const c = useTheme();
  const { isDark } = useThemeMode();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { items, looks, logs, palettes, categories, setDay } = useAtelier();
  const [chosen, setChosen] = useState<string[]>(() => (logs[day]?.pieceIds ?? []).filter((id) => items.some((item) => item.id === id)));
  const [gone] = useState(() => (logs[day]?.pieceIds ?? []).filter((id) => !items.some((item) => item.id === id)));
  const [category, setCategory] = useState<string | null>(null);
  const today = useToday();
  useBack(onClose);

  const date = parseKey(day);
  const tile = (width - 4) / 3;
  const shown = items.filter((item) => !category || item.category === category);

  const toggle = (item: Item) => {
    void Haptics.selectionAsync();
    setChosen((current) => (current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id]));
  };

  const save = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setDay(day, chosen.length > 0 ? [...chosen, ...gone] : []);
    showToast(chosen.length > 0 ? 'Logged' : 'Day cleared');
    onClose();
  };

  return (
    <Animated.View entering={SlideInDown.duration(360).reduceMotion(ReduceMotion.System)} exiting={FadeOut.duration(180).reduceMotion(ReduceMotion.System)} style={[StyleSheet.absoluteFill, styles.root, { backgroundColor: c.bg }]} accessibilityViewIsModal>
      <Animated.FlatList
        data={shown}
        numColumns={3}
        keyExtractor={(item) => item.id}
        extraData={chosen}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 110, gap: 2 }}
        ListHeaderComponent={(
          <View style={{ paddingTop: insets.top + 6 }}>
            <View style={styles.bar}>
              <View style={styles.flex}>
                <Type variant="display">{day === today ? 'Today' : weekday(date)}</Type>
                <Type color={c.ink2}>{dayAndMonth(date)}. Tap what you wore.</Type>
              </View>
              <IconButton icon="close" label="Close" onPress={onClose} />
            </View>
            {looks.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.looks}>
                {looks.map((look) => {
                  const placed = lookToPlaced(look, items);
                  const ids = look.pieces.map((piece) => piece.itemId).filter((id) => items.some((item) => item.id === id));
                  return (
                    <Press key={look.id} accessibilityLabel={`Use look ${look.name}`} onPress={() => { void Haptics.selectionAsync(); setChosen([...new Set(ids)]); }} style={[styles.look, { backgroundColor: tonesFrom(leadColor(placed, palettes), isDark).stage }]}>
                      <LookFlat placed={placed} width={84} height={116} shadow="none" />
                    </Press>
                  );
                })}
              </ScrollView>
            )}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
              {[null, ...categories.filter((name) => items.some((item) => item.category === name))].map((name) => (
                <Press key={name ?? 'all'} accessibilityRole="tab" accessibilityLabel={name ?? 'All'} accessibilityState={{ selected: name === category }} onPress={() => setCategory(name)} style={styles.tab}>
                  <Type variant="heading" color={name === category ? c.ink : c.ink3}>{name ?? 'All'}</Type>
                </Press>
              ))}
            </ScrollView>
          </View>
        )}
        renderItem={({ item }) => {
          const on = chosen.includes(item.id);
          const tones = tonesFrom(palettes[item.image]?.main, isDark);
          return (
            <Press accessibilityRole="checkbox" accessibilityLabel={itemDisplayName(item)} accessibilityState={{ checked: on }} onPress={() => toggle(item)} style={[styles.tile, { width: tile, height: tile * 1.24, backgroundColor: on ? tones.stage : tones.tile }]}>
              <Garment uri={item.image} style={{ width: tile * 0.78, height: tile * 0.98 }} />
              {on && <View style={[styles.check, { backgroundColor: c.ink }]}><Icon name="check" size={15} color={c.onInk} weight={2.6} /></View>}
            </Press>
          );
        }}
      />
      <View style={[styles.footer, { bottom: Math.max(insets.bottom, 12) + 10 }]}>
        <Button label={chosen.length > 0 ? `Log ${plural(chosen.length, 'piece')}` : logs[day] ? 'Clear day' : 'Nothing worn'} onPress={save} disabled={chosen.length === 0 && !logs[day]} style={styles.flex} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 25 },
  flex: { flex: 1 },
  row: { gap: 2 },
  bar: { flexDirection: 'row', alignItems: 'flex-start', paddingLeft: space.gutter, paddingRight: space.gutter - 12 },
  looks: { paddingHorizontal: space.gutter, gap: 2, paddingTop: 18 },
  look: { width: 104, height: 136, alignItems: 'center', justifyContent: 'center' },
  tabs: { paddingHorizontal: space.gutter, gap: 18, paddingVertical: 10 },
  tab: { minHeight: 48, justifyContent: 'center' },
  tile: { alignItems: 'center', justifyContent: 'center' },
  check: { position: 'absolute', right: 9, top: 9, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  footer: { position: 'absolute', left: space.gutter, right: space.gutter, flexDirection: 'row' },
});
