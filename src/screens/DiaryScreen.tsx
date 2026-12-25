import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { daysSince, dayAndMonth, monthCells, monthName, parseKey, weekday } from '../lib/dates';
import { itemDisplayName, plural } from '../lib/format';
import { arrange, leadColor } from '../lib/outfits';
import { tonesFrom } from '../lib/tones';
import { useAtelier } from '../store/atelier';
import { space, useTheme, useThemeMode } from '../theme';
import type { Item } from '../types';
import { Button, IconButton } from '../ui/Button';
import { Flag } from '../ui/Flag';
import { Garment } from '../ui/Garment';
import { LookFlat } from '../ui/LookFlat';
import { Press } from '../ui/Press';
import { StatusVeil } from '../ui/StatusVeil';
import { Type } from '../ui/Type';
import { useToday } from '../ui/useToday';
import { dayColors, dayPieces } from './dayColors';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const GAP = 5;

type Props = { onOpenPiece: (item: Item) => void; onLog: (key: string) => void; onAdd: () => void };

export function DiaryScreen({ onOpenPiece, onLog, onAdd }: Props) {
  const c = useTheme();
  const { isDark } = useThemeMode();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { items, logs, palettes, wears } = useAtelier();
  const today = useToday();
  const [viewed, setMonth] = useState<{ y: number; m: number } | null>(null);
  const [picked, setSelected] = useState<string | null>(null);
  const month = useMemo(() => viewed ?? { y: parseKey(today).getFullYear(), m: parseKey(today).getMonth() }, [viewed, today]);
  const selected = picked ?? today;

  const cells = useMemo(() => monthCells(month.y, month.m), [month]);
  const cell = (width - space.gutter * 2 - GAP * 6) / 7;
  const flagHeight = cell * 1.1;
  const worn = dayPieces(logs[selected], items);
  const tones = tonesFrom(leadColor(worn, palettes), isDark);
  const date = parseKey(selected);
  const future = selected > today;

  const loggedDays = cells.filter((key) => key && logs[key]?.pieceIds.length).length;
  const isCurrent = today.startsWith(`${month.y}-${String(month.m + 1).padStart(2, '0')}`);

  const mostWorn = useMemo(() => [...items].filter((item) => wears[item.id] > 0).sort((a, b) => wears[b.id] - wears[a.id]).slice(0, 10), [items, wears]);
  const waiting = useMemo(() => {
    const last: Record<string, string> = {};
    for (const [key, log] of Object.entries(logs)) for (const id of log.pieceIds) if (!last[id] || last[id] < key) last[id] = key;
    return items
      .map((item) => ({ item, last: last[item.id] ?? item.lastWornDate }))
      .filter(({ item, last: day }) => (day ? daysSince(day) > 45 : wears[item.id] === 0))
      .sort((a, b) => (a.last ?? '').localeCompare(b.last ?? ''))
      .slice(0, 10);
  }, [items, logs, wears]);
  const usedShare = items.length > 0 ? items.filter((item) => wears[item.id] > 0).length : 0;

  const step = (delta: number) => {
    void Haptics.selectionAsync();
    const next = new Date(month.y, month.m + delta, 1);
    setMonth({ y: next.getFullYear(), m: next.getMonth() });
  };

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 6, paddingBottom: insets.bottom + 120 }}>
      <View style={styles.bar}>
        <View style={styles.flex}>
          <Type variant="display">{monthName(new Date(month.y, month.m, 1))}</Type>
          <Type color={c.ink2}>{loggedDays === 0 ? (isCurrent ? 'Nothing logged yet' : `${month.y}`) : `${plural(loggedDays, 'day')} logged`}</Type>
        </View>
        <IconButton icon="left" label="Previous month" onPress={() => step(-1)} />
        <IconButton icon="right" label="Next month" disabled={isCurrent} onPress={() => step(1)} />
      </View>

      <View style={styles.week}>
        {DAYS.map((day) => <Type key={day} variant="small" center color={c.ink2} style={{ width: cell }}>{day}</Type>)}
      </View>
      <View style={styles.grid}>
        {cells.map((key, index) => {
          if (!key) return <View key={`lead-${index}`} style={{ width: cell }} />;
          const colors = dayColors(logs[key], items, palettes);
          const isSelected = key === selected;
          const later = key > today;
          return (
            <Press
              key={key}
              disabled={later}
              accessibilityLabel={`${dayAndMonth(parseKey(key))}${colors.length ? `, ${plural(colors.length, 'piece')} worn` : ', nothing logged'}`}
              accessibilityState={{ selected: isSelected }}
              onPress={() => { void Haptics.selectionAsync(); setSelected(key === today ? null : key); }}
              depth={0.92}
              style={{ width: cell }}
            >
              <Flag width={cell} height={flagHeight} colors={colors} empty={c.surface} />
              <View style={[styles.dayNumber, isSelected && { backgroundColor: c.ink }]}>
                <Type variant="small" center color={isSelected ? c.onInk : key === today ? c.ink : c.ink2} style={key === today && !isSelected ? styles.today : undefined}>{Number(key.slice(8))}</Type>
              </View>
            </Press>
          );
        })}
      </View>

      <Animated.View key={selected} entering={FadeIn.duration(240).reduceMotion(ReduceMotion.System)} style={[styles.day, { backgroundColor: worn.length > 0 ? tones.stage : c.surface }]}>
        <View style={styles.dayText}>
          <Type variant="title" color={worn.length > 0 ? tones.ink : c.ink}>{selected === today ? 'Today' : weekday(date)}</Type>
          <Type color={worn.length > 0 ? tones.ink2 : c.ink2}>{dayAndMonth(date)}</Type>
          <View style={styles.dayList}>
            {worn.length > 0
              ? worn.slice(0, 5).map((item) => (
                <Press key={item.id} accessibilityLabel={`Open ${itemDisplayName(item)}`} onPress={() => onOpenPiece(item)} hitSlop={4}>
                  <Type variant="label" color={tones.ink} numberOfLines={1}>{itemDisplayName(item)}</Type>
                </Press>
              ))
              : <Type color={c.ink2}>{items.length === 0 ? 'Add some clothes and you can log what you wear.' : 'What did you wear?'}</Type>}
          </View>
          <Button
            label={items.length === 0 ? 'Add pieces' : worn.length > 0 ? 'Edit' : 'Log outfit'}
            ink={worn.length > 0 ? tones.ink : undefined}
            tone={worn.length > 0 ? 'veil' : 'solid'}
            disabled={future}
            style={styles.dayAction}
            onPress={() => (items.length === 0 ? onAdd() : onLog(selected))}
          />
        </View>
        {worn.length > 0 && <LookFlat placed={arrange(worn)} width={width * 0.44} height={268} />}
      </Animated.View>

      {mostWorn.length > 0 && (
        <Shelf title="Most worn" note={usedShare === items.length ? 'Everything you own has been worn.' : `You’ve worn ${usedShare} of your ${plural(items.length, 'piece')}.`}>
          {mostWorn.map((item) => (
            <ShelfPiece key={item.id} item={item} note={wears[item.id] === 1 ? 'Once' : `${wears[item.id]} times`} tint={tonesFrom(palettes[item.image]?.main, isDark).tile} onPress={() => onOpenPiece(item)} />
          ))}
        </Shelf>
      )}
      {waiting.length > 0 && mostWorn.length > 0 && (
        <Shelf title="Waiting their turn" note="Wear one this week, or let it go.">
          {waiting.map(({ item, last }) => (
            <ShelfPiece key={item.id} item={item} note={last ? `${daysSince(last)} days ago` : 'Not worn yet'} tint={tonesFrom(palettes[item.image]?.main, isDark).tile} onPress={() => onOpenPiece(item)} />
          ))}
        </Shelf>
      )}
    </ScrollView>
    <StatusVeil />
    </View>
  );
}

function Shelf({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  const c = useTheme();
  return (
    <View style={styles.shelf}>
      <Type variant="title" style={styles.inset}>{title}</Type>
      <Type color={c.ink2} style={styles.inset}>{note}</Type>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelfContent}>{children}</ScrollView>
    </View>
  );
}

function ShelfPiece({ item, note, tint, onPress }: { item: Item; note: string; tint: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Press accessibilityLabel={`${itemDisplayName(item)}, ${note}`} onPress={onPress} style={styles.shelfPiece}>
      <View style={[styles.shelfTile, { backgroundColor: tint }]}><Garment uri={item.image} style={styles.shelfImage} /></View>
      <Type variant="small" numberOfLines={1} style={styles.shelfName}>{itemDisplayName(item)}</Type>
      <Type variant="small" color={c.ink2}>{note}</Type>
    </Press>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  inset: { paddingHorizontal: space.gutter },
  bar: { flexDirection: 'row', alignItems: 'flex-start', paddingLeft: space.gutter, paddingRight: space.gutter - 12 },
  week: { flexDirection: 'row', gap: GAP, paddingHorizontal: space.gutter, marginTop: 22, marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: 7, paddingHorizontal: space.gutter },
  dayNumber: { marginTop: 4, alignSelf: 'center', minWidth: 30, borderRadius: 10 },
  today: { textDecorationLine: 'underline' },
  day: { marginTop: 26, flexDirection: 'row', alignItems: 'center', paddingVertical: 24, paddingLeft: space.gutter, minHeight: 200 },
  dayText: { flex: 1, alignSelf: 'stretch' },
  dayList: { marginTop: 14, gap: 5, flex: 1 },
  dayAction: { alignSelf: 'flex-start', marginTop: 18, minHeight: 48 },
  shelf: { marginTop: 40 },
  shelfContent: { paddingHorizontal: space.gutter, gap: 2, marginTop: 16 },
  shelfPiece: { width: 132 },
  shelfTile: { width: 132, height: 166, alignItems: 'center', justifyContent: 'center' },
  shelfImage: { width: 104, height: 134 },
  shelfName: { marginTop: 8, marginRight: 8 },
});
