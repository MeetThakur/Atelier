import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import * as Haptics from 'expo-haptics';
import { seasons } from '../constants';
import { relativeDay } from '../lib/dates';
import { lookToPlaced } from '../lib/outfits';
import { formatSeason, itemDisplayName } from '../lib/format';
import { tonesFrom } from '../lib/tones';
import { useAtelier } from '../store/atelier';
import { fonts, space, useTheme, useThemeMode } from '../theme';
import type { Item, SavedOutfit } from '../types';
import { showAlert } from '../ui/AlertHost';
import { covered } from '../ui/covered';
import { Button, Chip, IconButton } from '../ui/Button';
import { Garment } from '../ui/Garment';
import { LookFlat } from '../ui/LookFlat';
import { Press } from '../ui/Press';
import { Sheet } from '../ui/Sheet';
import { Stage } from '../ui/Stage';
import { dismissToast, showToast } from '../ui/Toast';
import { Type } from '../ui/Type';
import { useBack } from '../ui/useBack';
import { useToday } from '../ui/useToday';

export type Rect = { x: number; y: number; width: number; height: number };

type Props = {
  item: Item;
  from: Rect | null;
  onClose: () => void;
  onOpenPiece: (item: Item) => void;
  onOpenLook: (look: SavedOutfit) => void;
  onStyle: (item: Item) => void;
  onRemove: (item: Item) => void;
};

const OPEN = Easing.bezier(0.22, 1, 0.36, 1);

export const MODEL_WAITING = { title: 'Not ready yet', message: 'The tool that removes backgrounds is still downloading. Check you’re online and try again in a minute.' };

export function PieceDetail({ item, from, onClose, onOpenPiece, onOpenLook, onStyle, onRemove }: Props) {
  const c = useTheme();
  const { isDark } = useThemeMode();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { palettes, wears, logs, looks, items, toggleFavorite, updateItem, setDay, liftItem, discardPhotos } = useAtelier();
  const today = useToday();
  const [editing, setEditing] = useState(false);
  const [lifting, setLifting] = useState(false);

  const palette = palettes[item.image];
  const tones = tonesFrom(palette?.main, isDark);
  const stageHeight = Math.round(height * 0.58);
  const opaque = palette ? !palette.cutout : false;
  const target: Rect = {
    x: width * 0.11,
    y: insets.top + 58,
    width: width * 0.78,
    height: stageHeight - insets.top - 58 - 44,
  };
  const start = from ?? { x: width * 0.2, y: height * 0.3, width: width * 0.6, height: height * 0.4 };

  const progress = useSharedValue(0);
  const drag = useSharedValue(0);
  const scroll = useSharedValue(0);
  const pulling = useSharedValue(false);
  const closing = useSharedValue(false);

  useEffect(() => {
    progress.set(withTiming(1, { duration: reduced ? 0 : 460, easing: OPEN }));
  }, [progress, reduced]);

  const close = useCallback(() => {
    if (closing.get()) return;
    closing.set(true);
    progress.set(withTiming(0, { duration: reduced ? 0 : 300, easing: Easing.bezier(0.4, 0, 0.2, 1) }, (finished) => {
      if (finished) scheduleOnRN(onClose);
    }));
  }, [closing, onClose, progress, reduced]);
  useBack(close);

  const pull = Gesture.Pan()
    .activeOffsetY(14)
    .failOffsetX([-24, 24])
    .onBegin(() => pulling.set(scroll.get() <= 1))
    .onUpdate(({ translationY }) => {
      if (pulling.get() && scroll.get() <= 1) drag.set(Math.max(0, translationY));
    })
    .onEnd(({ velocityY }) => {
      if (drag.get() > 110 || (velocityY > 900 && drag.get() > 20)) scheduleOnRN(close);
      drag.set(withTiming(0, { duration: 260, easing: OPEN }));
    });

  const onScroll = useAnimatedScrollHandler(({ contentOffset }) => scroll.set(contentOffset.y));

  const backdrop = useAnimatedStyle(() => ({ opacity: interpolate(progress.get(), [0, 0.45], [0, 1], 'clamp') * interpolate(drag.get(), [0, 420], [1, 0.4], 'clamp') }));
  const hero = useAnimatedStyle(() => {
    const p = progress.get();
    const shrink = interpolate(drag.get(), [0, 420], [1, 0.72], 'clamp');
    const fromScale = Math.max(start.width / target.width, start.height / target.height) * 0.92;
    const dx = start.x + start.width / 2 - (target.x + target.width / 2);
    const dy = start.y + start.height / 2 - (target.y + target.height / 2);
    return {
      transform: [
        { translateX: dx * (1 - p) },
        { translateY: dy * (1 - p) + drag.get() * 0.7 - scroll.get() * 0.45 },
        { scale: (fromScale + (1 - fromScale) * p) * shrink },
      ],
    };
  });
  const content = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.4, 1], [0, 1], 'clamp') * interpolate(drag.get(), [0, 160], [1, 0], 'clamp'),
    transform: [{ translateY: (1 - progress.get()) * 70 + drag.get() }],
  }));

  const count = wears[item.id] ?? 0;
  const lastWorn = useMemo(
    () => Object.keys(logs).filter((day) => logs[day].pieceIds.includes(item.id)).sort().at(-1) ?? item.lastWornDate,
    [logs, item.id, item.lastWornDate],
  );
  const wornToday = logs[today]?.pieceIds.includes(item.id) ?? false;
  const inLooks = looks.filter((look) => look.pieces.some((piece) => piece.itemId === item.id));
  const companions = useMemo(() => {
    const together: Record<string, number> = {};
    for (const log of Object.values(logs)) {
      if (!log.pieceIds.includes(item.id)) continue;
      for (const id of log.pieceIds) if (id !== item.id) together[id] = (together[id] ?? 0) + 1;
    }
    return items.filter((other) => together[other.id]).sort((a, b) => together[b.id] - together[a.id]).slice(0, 8);
  }, [logs, items, item.id]);

  const toggleToday = () => {
    const pieces = logs[today]?.pieceIds ?? [];
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setDay(today, wornToday ? pieces.filter((id) => id !== item.id) : [...pieces, item.id]);
    showToast(wornToday ? 'Taken off today' : 'Added to today');
  };

  const lift = async () => {
    setLifting(true);
    const result = await liftItem(item);
    setLifting(false);
    if (result === 'model') showAlert(MODEL_WAITING.title, MODEL_WAITING.message);
    if (result === 'garment') showAlert('Couldn’t find the garment', 'A plain, contrasting background helps. Try photographing it flat on a bed or the floor.');
  };

  const useOriginal = () => {
    const { image, original } = item;
    dismissToast();
    updateItem(item.id, { image: original, original: undefined });
    showToast('Original photo restored', {
      action: { label: 'Undo', onPress: () => updateItem(item.id, { image, original }) },
      onExpire: () => discardPhotos([image]),
    });
  };

  return (
    <View style={[StyleSheet.absoluteFill, styles.root]} accessibilityViewIsModal>
      <View style={styles.flex} {...covered(editing)}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }, backdrop]}>
          <View style={{ height: stageHeight + 40 }}>
            <Stage color={tones.stage} />
          </View>
        </Animated.View>

        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: target.x, top: target.y, width: target.width, height: target.height }, hero]}>
          <Garment uri={item.image} shadow={opaque ? 'soft' : 'lifted'} style={StyleSheet.absoluteFill} />
        </Animated.View>

        <GestureDetector gesture={Gesture.Simultaneous(pull, Gesture.Native())}>
          <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} bounces={false} overScrollMode="never">
            <Animated.View style={content}>
              <View style={{ height: stageHeight - 16 }} />
              <View style={[styles.panel, { backgroundColor: c.bg, minHeight: height - stageHeight + 80, paddingBottom: insets.bottom + 40 }]}>
                <View style={styles.titleRow}>
                  <Type variant="display" style={styles.flex}>{itemDisplayName(item)}</Type>
                  <IconButton
                    icon="heart"
                    label={item.favorite ? 'Remove from favourites' : 'Add to favourites'}
                    filled={item.favorite}
                    selected={Boolean(item.favorite)}
                    background={c.surface}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      toggleFavorite(item.id);
                    }}
                  />
                </View>
                <Type color={c.ink2} style={styles.meta}>
                  {item.category} · {formatSeason(item.season)}{'\n'}
                  {count === 0 ? 'Not worn yet' : `Worn ${count === 1 ? 'once' : `${count} times`}${lastWorn ? `, last ${relativeDay(lastWorn)}` : ''}`}
                </Type>

                <View style={styles.actions}>
                  <Button label="Style it" icon="hanger" style={styles.flex} onPress={() => onStyle(item)} />
                  <Button label={wornToday ? 'Worn today' : 'Wear today'} icon={wornToday ? 'check' : undefined} tone="soft" style={styles.flex} onPress={toggleToday} />
                </View>

                {opaque && (
                  <Press onPress={lift} disabled={lifting} style={[styles.lift, { backgroundColor: c.surface }]}>
                    <View style={styles.flex}>
                      <Type variant="label">{lifting ? 'Lifting it off the background…' : 'Remove the background'}</Type>
                      <Type variant="small" color={c.ink2}>Done on your phone. The photo stays private.</Type>
                    </View>
                  </Press>
                )}

                {inLooks.length > 0 && (
                  <Rail title={inLooks.length === 1 ? 'In one look' : `In ${inLooks.length} looks`}>
                    {inLooks.map((look) => {
                      const placed = lookToPlaced(look, items);
                      return (
                        <Press key={look.id} accessibilityLabel={`Open look ${look.name}`} onPress={() => onOpenLook(look)} style={[styles.lookTile, { backgroundColor: tones.tile }]}>
                          <LookFlat placed={placed} width={104} height={142} shadow="none" />
                        </Press>
                      );
                    })}
                  </Rail>
                )}

                {companions.length > 0 && (
                  <Rail title="Worn with">
                    {companions.map((other) => (
                      <Press key={other.id} accessibilityLabel={`Open ${itemDisplayName(other)}`} onPress={() => onOpenPiece(other)} style={[styles.pieceTile, { backgroundColor: tonesFrom(palettes[other.image]?.main, isDark).tile }]}>
                        <Garment uri={other.image} style={styles.pieceImage} />
                      </Press>
                    ))}
                  </Rail>
                )}

                {item.original && item.original !== item.image && (
                  <Press onPress={useOriginal} style={[styles.lift, styles.restore, { backgroundColor: c.surface }]}>
                    <Type variant="label">Use the original photo</Type>
                  </Press>
                )}

                <View style={styles.footerRow}>
                  <Button label="Edit details" icon="pencil" tone="soft" style={styles.flex} onPress={() => setEditing(true)} />
                  <Button label="Remove" icon="trash" tone="danger" style={styles.flex} onPress={() => onRemove(item)} />
                </View>
              </View>
            </Animated.View>
          </Animated.ScrollView>
        </GestureDetector>

        <Animated.View pointerEvents="box-none" style={[styles.topBar, { top: insets.top + 6 }, content]}>
          <IconButton icon="close" label="Close" color={tones.ink} background={tones.veil} onPress={close} />
        </Animated.View>
      </View>

      {editing && <EditSheet item={item} onClose={() => setEditing(false)} onSave={(changes) => updateItem(item.id, changes)} />}
    </View>
  );
}

function Rail({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.rail}>
      <Type variant="heading">{title}</Type>
      <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.railScroll} contentContainerStyle={styles.railContent}>
        {children}
      </Animated.ScrollView>
    </View>
  );
}

function EditSheet({ item, onClose, onSave }: { item: Item; onClose: () => void; onSave: (changes: Partial<Item>) => void }) {
  const c = useTheme();
  const { categories } = useAtelier();
  const [name, setName] = useState(item.name);

  const commitName = () => {
    const next = name.trim();
    if (next && next !== item.name) onSave({ name: next });
  };

  return (
    <Sheet title="Edit details" onClose={() => { commitName(); onClose(); }}>
      <Field label="Name">
        <TextInput
          value={name}
          onChangeText={setName}
          onBlur={commitName}
          onSubmitEditing={commitName}
          returnKeyType="done"
          maxLength={60}
          accessibilityLabel="Name"
          selectionColor={c.ink}
          cursorColor={c.ink}
          style={[styles.input, { backgroundColor: c.surface, color: c.ink }]}
        />
      </Field>
      <Field label="Category">
        <View style={styles.wrap}>
          {categories.map((category) => (
            <Chip key={category} label={category} selected={item.category === category} onPress={() => { void Haptics.selectionAsync(); onSave({ category }); }} />
          ))}
        </View>
      </Field>
      <Field label="Season">
        <View style={styles.wrap}>
          {seasons.map((season) => (
            <Chip key={season} label={formatSeason(season)} selected={(item.season ?? 'All-Season') === season} onPress={() => { void Haptics.selectionAsync(); onSave({ season }); }} />
          ))}
        </View>
      </Field>
    </Sheet>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const c = useTheme();
  return (
    <View style={styles.field}>
      <Type variant="label" color={c.ink2} style={styles.fieldLabel}>{label}</Type>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 20 },
  flex: { flex: 1 },
  topBar: { position: 'absolute', right: space.gutter - 4 },
  panel: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderCurve: 'continuous', paddingHorizontal: space.gutter, paddingTop: 26 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  meta: { marginTop: 8 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 22 },
  lift: { marginTop: 8, borderRadius: 27, paddingHorizontal: 24, paddingVertical: 14, flexDirection: 'row', alignItems: 'center' },
  restore: { marginTop: 36 },
  rail: { marginTop: 36 },
  railScroll: { marginHorizontal: -space.gutter, marginTop: 14 },
  railContent: { paddingHorizontal: space.gutter, gap: 2 },
  lookTile: { width: 128, height: 170, alignItems: 'center', justifyContent: 'center' },
  pieceTile: { width: 112, height: 140, alignItems: 'center', justifyContent: 'center' },
  pieceImage: { width: 88, height: 112 },
  footerRow: { flexDirection: 'row', gap: 8, marginTop: 40 },
  field: { marginTop: 6, marginBottom: 20 },
  fieldLabel: { marginBottom: 10 },
  input: { minHeight: 54, borderRadius: 27, paddingHorizontal: 22, fontFamily: fonts.medium, fontSize: 16 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
