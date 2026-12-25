import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { dayAndMonth, parseKey, shortDate, weekday, weekOf } from '../lib/dates';
import { hexToLch } from '../lib/oklch';
import { arrange, leadColor, placedToLook, suggestOutfit } from '../lib/outfits';
import { roleOf, type Role } from '../lib/roles';
import { tonesFrom, type Tones } from '../lib/tones';
import { useAtelier } from '../store/atelier';
import { space, useThemeMode } from '../theme';
import type { Item } from '../types';
import { Button, IconButton } from '../ui/Button';
import { Flag } from '../ui/Flag';
import { LookFlat } from '../ui/LookFlat';
import { Press } from '../ui/Press';
import { Silhouette } from '../ui/Silhouette';
import { Stage } from '../ui/Stage';
import { dismissToast, showToast } from '../ui/Toast';
import { Type } from '../ui/Type';
import { useToday } from '../ui/useToday';
import { dayColors, dayPieces } from './dayColors';
import { Rail, type RailHandle } from './Mixer';
import { Welcome } from './Welcome';

type Pick = { id: string | null; index: number };
type Picks = Record<Role, Pick>;

const NONE: Pick = { id: null, index: 0 };

const pickOf = (item: Item, list: (Item | null)[]): Pick => ({ id: item.id, index: Math.max(0, list.findIndex((other) => other?.id === item.id)) });

const place = (pick: Pick, list: (Item | null)[]): number => {
  const found = list.findIndex((item) => (item?.id ?? null) === pick.id);
  return found >= 0 ? found : Math.max(0, Math.min(pick.index, list.length - 1));
};

type Props = {
  seed: { item: Item; token: number } | null;
  onOpenPiece: (item: Item) => void;
  onOpenSettings: () => void;
  onOpenDiary: () => void;
  onAdd: () => void;
  onPhotos: (source: 'camera' | 'library') => void;
};

const BAR_SPACE = 76;

export function TodayScreen({ seed, onOpenPiece, onOpenSettings, onOpenDiary, onAdd, onPhotos }: Props) {
  const { isDark } = useThemeMode();
  const { items, loaded } = useAtelier();
  if (!loaded) return <Stage color={tonesFrom(null, isDark).stage} />;
  if (items.length === 0) return <Welcome onPhotos={onPhotos} onOpenSettings={onOpenSettings} />;
  return <Dressing key={seed?.token ?? 0} seed={seed} onOpenPiece={onOpenPiece} onOpenSettings={onOpenSettings} onOpenDiary={onOpenDiary} onAdd={onAdd} />;
}

function Dressing({ seed, onOpenPiece, onOpenSettings, onOpenDiary, onAdd }: Omit<Props, 'onPhotos'>) {
  const { isDark } = useThemeMode();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { items, logs, palettes, wearToday, setDay, restoreDay, saveLook } = useAtelier();

  const groups = useMemo(() => {
    const by = (role: Role) => items.filter((item) => roleOf(item.category) === role);
    const rails: Record<Role, (Item | null)[]> = { top: by('top'), bottom: by('bottom'), full: by('full'), shoes: by('shoes'), extra: [null, ...by('extra')] };
    return rails;
  }, [items]);

  const [start] = useState(() => {
    const suggested = suggestOutfit(items);
    const chosen: Picks = { top: NONE, bottom: NONE, full: NONE, shoes: NONE, extra: NONE };
    for (const item of seed ? [...suggested, seed.item] : suggested) chosen[roleOf(item.category)] = pickOf(item, groups[roleOf(item.category)]);
    const seedRole = seed ? roleOf(seed.item.category) : null;
    return { chosen, onePiece: seedRole === 'full' || (seedRole !== 'top' && seedRole !== 'bottom' && chosen.full.id !== null) };
  });
  const [onePiece, setOnePiece] = useState(start.onePiece);
  const [picks, setPicks] = useState<Picks>(start.chosen);
  const [touched, setTouched] = useState<Role>(seed ? roleOf(seed.item.category) : start.onePiece ? 'full' : 'top');
  const [changing, setChanging] = useState(Boolean(seed));
  const [color, setColor] = useState<string | null>(null);

  const topRail = useRef<RailHandle>(null);
  const bottomRail = useRef<RailHandle>(null);
  const fullRail = useRef<RailHandle>(null);
  const shoesRail = useRef<RailHandle>(null);
  const extraRail = useRef<RailHandle>(null);

  const find = useCallback((slot: Role): Item | null => groups[slot][place(picks[slot], groups[slot])] ?? null, [groups, picks]);

  const outfit = useMemo(() => {
    const slots: Role[] = onePiece ? ['full', 'shoes', 'extra'] : ['top', 'bottom', 'shoes', 'extra'];
    return slots.map(find).filter((item): item is Item => item !== null);
  }, [find, onePiece]);

  const today = useToday();
  const log = logs[today];
  const worn = useMemo(() => dayPieces(log, items), [log, items]);
  const dressed = worn.length > 0 && !changing;

  const wanted = useMemo(() => {
    if (dressed) return leadColor(worn, palettes);
    const latest = find(touched);
    const main = latest ? palettes[latest.image]?.main : undefined;
    return main && hexToLch(main).c > 0.035 ? main : leadColor(outfit, palettes);
  }, [dressed, worn, palettes, find, touched, outfit]);

  useEffect(() => {
    const timer = setTimeout(() => setColor(wanted), 140);
    return () => clearTimeout(timer);
  }, [wanted]);

  const tones = tonesFrom(color ?? wanted, isDark);
  const origin = dressed ? 0.5 : touched === 'top' ? 0.34 : touched === 'shoes' || touched === 'extra' ? 0.76 : 0.56;

  const headerHeight = insets.top + 96;
  const footer = Math.max(insets.bottom, 12) + BAR_SPACE;
  const room = Math.max(360, height - headerHeight - footer - 70);
  const lowHeight = Math.round(room * 0.19);
  const main = room - lowHeight;
  const topHeight = Math.round(main * 0.46);
  const bottomHeight = main - topHeight;
  const tuck = Math.round(main * 0.055);
  const wide = width * 0.66;

  const choose = (slot: Role) => (index: number) => {
    const id = groups[slot][index]?.id ?? null;
    setPicks((current) => (current[slot].id === id && current[slot].index === index ? current : { ...current, [slot]: { id, index } }));
    setTouched(slot);
  };
  const indexOf = (slot: Role) => place(picks[slot], groups[slot]);

  const change = () => {
    const roles = worn.map((item) => roleOf(item.category));
    const next: Picks = { ...picks, extra: NONE };
    for (const item of [...worn].reverse()) next[roleOf(item.category)] = pickOf(item, groups[roleOf(item.category)]);
    const whole = roles.includes('full') || (onePiece && !roles.includes('top') && !roles.includes('bottom'));
    setPicks(next);
    setOnePiece(whole);
    setTouched(whole ? 'full' : 'top');
    setChanging(true);
  };

  const shuffle = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const spin = (rail: RailHandle | null, slot: Role, duration: number) => {
      const count = groups[slot].length;
      if (count < 2) return;
      const to = Math.floor(Math.random() * (count - 1));
      rail?.spinTo(to >= indexOf(slot) ? to + 1 : to, duration);
    };
    if (onePiece) spin(fullRail.current, 'full', 900);
    else {
      spin(topRail.current, 'top', 800);
      spin(bottomRail.current, 'bottom', 1050);
    }
    spin(shoesRail.current, 'shoes', 1250);
    spin(extraRail.current, 'extra', 1400);
  };

  const wear = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    dismissToast();
    wearToday(outfit.map((item) => item.id));
    setChanging(false);
  };

  const keep = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    saveLook({ name: `Look, ${shortDate(new Date())}`, pieces: placedToLook(arrange(dressed ? worn : outfit)) });
    showToast('Saved to Looks');
  };

  const clear = () => {
    const previous = log;
    change();
    setDay(today, []);
    showToast('Today cleared', {
      action: {
        label: 'Undo',
        onPress: () => {
          if (previous && restoreDay(previous)) setChanging(false);
        },
      },
    });
  };

  const now = parseKey(today);
  const week = weekOf(now);

  return (
    <View style={styles.flex}>
      <Stage color={tones.stage} originY={origin} />

      <View style={[styles.header, { paddingTop: insets.top + 6, height: headerHeight }]}>
        <View style={styles.flex}>
          <Type variant="display" color={tones.ink}>{weekday(now)}</Type>
          <Type color={tones.ink2}>{dressed ? 'You’re dressed' : dayAndMonth(now)}</Type>
        </View>
        <Week keys={week} colors={week.map((key) => dayColors(logs[key], items, palettes))} today={today} tones={tones} onPress={onOpenDiary} />
        <IconButton icon="settings" label="Settings" color={tones.ink} onPress={onOpenSettings} style={styles.more} />
      </View>

      {dressed ? (
        <Animated.View key="dressed" entering={FadeIn.duration(420).reduceMotion(ReduceMotion.System)} style={[styles.dressed, { height: room }]}>
          <LookFlat placed={arrange(worn)} width={width * 0.84} height={room - 8} shadow="lifted" />
        </Animated.View>
      ) : (
        <Animated.View key="mixer" entering={FadeIn.duration(320).reduceMotion(ReduceMotion.System)} style={{ height: room }}>
          {onePiece ? (
            <Rail ref={fullRail} role="full" label="Dresses" items={groups.full} startIndex={indexOf('full')} width={width} height={main} step={wide} pieceHeight={main * 0.97} tones={tones} onChange={choose('full')} onOpen={onOpenPiece} onAdd={onAdd} />
          ) : (
            <>
              <View style={[styles.front, { height: topHeight }]}>
                <Rail ref={topRail} role="top" label="Tops" items={groups.top} startIndex={indexOf('top')} width={width} height={topHeight} step={wide} pieceHeight={topHeight} tones={tones} onChange={choose('top')} onOpen={onOpenPiece} onAdd={onAdd} />
              </View>
              <View style={{ height: bottomHeight + tuck, marginTop: -tuck }}>
                <Rail ref={bottomRail} role="bottom" label="Bottoms" items={groups.bottom} startIndex={indexOf('bottom')} width={width} height={bottomHeight + tuck} step={wide} pieceHeight={bottomHeight + tuck} tones={tones} onChange={choose('bottom')} onOpen={onOpenPiece} onAdd={onAdd} />
              </View>
            </>
          )}
          <View style={[styles.low, { height: lowHeight }]}>
            <Rail ref={shoesRail} peek="left" role="shoes" label="Shoes" items={groups.shoes} startIndex={indexOf('shoes')} width={width * 0.56} height={lowHeight} step={width * 0.36} pieceHeight={lowHeight * 0.86} tones={tones} onChange={choose('shoes')} onOpen={onOpenPiece} onAdd={onAdd} />
            <Rail ref={extraRail} peek="right" role="extra" label="Accessories" items={groups.extra} startIndex={indexOf('extra')} width={width * 0.44} height={lowHeight} step={width * 0.3} pieceHeight={lowHeight * 0.86} tones={tones} onChange={choose('extra')} onOpen={onOpenPiece} onAdd={onAdd} />
          </View>
        </Animated.View>
      )}

      <View style={[styles.actions, { bottom: footer }]}>
        <Button
          label={dressed ? 'Change outfit' : 'Wear this today'}
          ink={tones.ink}
          style={styles.flex}
          disabled={!dressed && outfit.length === 0}
          onPress={dressed ? change : wear}
        />
        {dressed
          ? <IconButton icon="undo" label="Clear today" size={54} color={tones.ink} background={tones.veil} onPress={clear} />
          : <IconButton icon="shuffle" label="Shuffle outfit" size={54} color={tones.ink} background={tones.veil} onPress={shuffle} />}
        <IconButton icon="bookmark" label="Save as a look" size={54} color={tones.ink} background={tones.veil} disabled={!dressed && outfit.length === 0} onPress={keep} />
        {!dressed && groups.full.length > 0 && (
          <Press
            accessibilityLabel={onePiece ? 'Switch to tops and bottoms' : 'Switch to dresses'}
            onPress={() => {
              void Haptics.selectionAsync();
              setOnePiece(!onePiece);
              setTouched(onePiece ? 'top' : 'full');
            }}
            style={[styles.switch, { backgroundColor: tones.veil }]}
          >
            <ModeGlyph onePiece={onePiece} color={tones.ink} />
          </Press>
        )}
      </View>
    </View>
  );
}

function ModeGlyph({ onePiece, color }: { onePiece: boolean; color: string }) {
  return onePiece ? (
    <View style={styles.pair}>
      <Silhouette role="top" width={22} height={15} color={color} />
      <Silhouette role="bottom" width={14} height={17} color={color} />
    </View>
  ) : <Silhouette role="full" width={24} height={32} color={color} />;
}

function Week({ keys, colors, today, tones, onPress }: { keys: string[]; colors: string[][]; today: string; tones: Tones; onPress: () => void }) {
  return (
    <Press accessibilityLabel="This week. Opens your diary" onPress={onPress} hitSlop={12} style={styles.week}>
      {keys.map((key, i) => (
        <Flag key={key} width={14} height={22} colors={colors[i]} empty={tones.shape} outline={key === today ? tones.ink : undefined} />
      ))}
    </Press>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  front: { zIndex: 2 },
  header: { paddingHorizontal: space.gutter, flexDirection: 'row', alignItems: 'flex-start' },
  more: { marginRight: -12, marginTop: 2 },
  week: { flexDirection: 'row', gap: 3, marginTop: 15, marginLeft: 8, marginRight: 4 },
  dressed: { alignItems: 'center', justifyContent: 'center' },
  low: { flexDirection: 'row', alignItems: 'center' },
  actions: { position: 'absolute', left: space.gutter, right: space.gutter, flexDirection: 'row', gap: 8 },
  switch: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  pair: { alignItems: 'center', gap: 1 },
});
