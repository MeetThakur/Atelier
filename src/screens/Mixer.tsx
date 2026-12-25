import { memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing, interpolate, scrollTo, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import * as Haptics from 'expo-haptics';
import { itemDisplayName } from '../lib/format';
import type { Role } from '../lib/roles';
import type { Tones } from '../lib/tones';
import type { Item } from '../types';
import { Garment } from '../ui/Garment';
import { Press } from '../ui/Press';
import { Silhouette } from '../ui/Silhouette';
import { Type } from '../ui/Type';

type Peek = 'both' | 'left' | 'right';
export type RailHandle = { spinTo: (index: number, duration: number) => void };

type RailProps = {
  ref?: Ref<RailHandle>;
  role: Role;
  label: string;
  items: (Item | null)[];
  startIndex: number;
  width: number;
  height: number;
  step: number;
  pieceHeight: number;
  tones: Tones;
  peek?: Peek;
  onChange: (index: number) => void;
  onOpen: (item: Item) => void;
  onAdd: () => void;
};

export const BLEED = 34;

const tick = () => void Haptics.selectionAsync();

export function Rail({ ref, role, label, items, startIndex, width, height, step, pieceHeight, tones, peek = 'both', onChange, onOpen, onAdd }: RailProps) {
  const list = useAnimatedRef<Animated.FlatList<Item | null>>();
  const reduced = useReducedMotion();
  const x = useSharedValue(startIndex * step);
  const spin = useSharedValue(-1);
  const latest = useRef(onChange);
  const inset = (width - step) / 2;
  const count = items.length;

  const wanted = useRef(startIndex);
  const order = useMemo(() => items.map((item) => item?.id ?? '').join(), [items]);
  const shown = useRef(order);

  useEffect(() => {
    latest.current = onChange;
    wanted.current = startIndex;
  }, [onChange, startIndex]);

  const jump = useCallback((index: number) => {
    x.set(index * step);
    list.current?.scrollToOffset({ offset: index * step, animated: false });
  }, [list, step, x]);

  useEffect(() => {
    if (shown.current === order) return;
    shown.current = order;
    jump(wanted.current);
  }, [order, jump]);

  const report = useCallback((index: number) => latest.current(index), []);
  const onScroll = useAnimatedScrollHandler(({ contentOffset }) => x.set(contentOffset.x));

  useAnimatedReaction(
    () => Math.min(count - 1, Math.max(0, Math.round(x.get() / step))),
    (index, previous) => {
      if (previous === null || index === previous) return;
      scheduleOnRN(tick);
      scheduleOnRN(report, index);
    },
    [step, count],
  );

  useAnimatedReaction(
    () => spin.get(),
    (value) => {
      if (value >= 0) scrollTo(list, value, 0, false);
    },
  );

  useImperativeHandle(ref, () => ({
    spinTo: (index, duration) => {
      if (reduced) return jump(index);
      spin.set(x.get());
      spin.set(withTiming(index * step, { duration, easing: Easing.bezier(0.16, 0.84, 0.24, 1) }, () => spin.set(-1)));
    },
  }), [jump, reduced, spin, step, x]);

  if (items.every((item) => item === null)) {
    return (
      <Press accessibilityLabel={`Add ${label.toLowerCase()}`} onPress={onAdd} style={[styles.center, { width, height }]}>
        <Silhouette role={role} width={step * 0.8} height={pieceHeight * 0.86} color={tones.shape} />
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Type variant="label" color={tones.ink}>{width > 240 ? `Add ${label.toLowerCase()}` : 'Add'}</Type>
        </View>
      </Press>
    );
  }

  return (
    <Animated.FlatList
      ref={list}
      accessibilityLabel={`${label}, swipe to change`}
      horizontal
      data={items}
      keyExtractor={(item, index) => item?.id ?? `none-${index}`}
      getItemLayout={(_, index) => ({ length: step, offset: step * index, index })}
      initialScrollIndex={startIndex}
      initialNumToRender={5}
      windowSize={7}
      showsHorizontalScrollIndicator={false}
      snapToInterval={step}
      decelerationRate="fast"
      overScrollMode="never"
      onScroll={onScroll}
      scrollEventThrottle={16}
      style={{ width, height: height + BLEED, marginBottom: -BLEED, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: inset }}
      renderItem={({ item, index }) => (
        <Cell item={item} index={index} x={x} step={step} height={height} pieceHeight={pieceHeight} tones={tones} label={label} peek={peek} onOpen={onOpen} />
      )}
    />
  );
}

type CellProps = {
  item: Item | null;
  index: number;
  x: SharedValue<number>;
  step: number;
  height: number;
  pieceHeight: number;
  tones: Tones;
  label: string;
  peek: Peek;
  onOpen: (item: Item) => void;
};

const Cell = memo(function Cell({ item, index, x, step, height, pieceHeight, tones, label, peek, onOpen }: CellProps) {
  const motion = useAnimatedStyle(() => {
    const offset = x.get() / step - index;
    const away = Math.min(1, Math.abs(offset));
    const hidden = (peek === 'left' && offset < 0) || (peek === 'right' && offset > 0);
    return {
      opacity: interpolate(away, [0, 1], [1, hidden ? 0 : 0.3]),
      transform: [
        { translateX: interpolate(offset, [-1, 0, 1], [-step * 0.2, 0, step * 0.2], 'clamp') },
        { translateY: interpolate(away, [0, 1], [0, 10]) },
        { scale: interpolate(away, [0, 1], [1, 0.72]) },
      ],
    };
  });

  return (
    <Animated.View style={[styles.center, { width: step, height }, motion]}>
      {item ? (
        <Press accessibilityLabel={itemDisplayName(item)} accessibilityHint="Opens this piece" depth={0.97} onPress={() => onOpen(item)}>
          <Garment uri={item.image} shadow="lifted" style={{ width: step * 0.98, height: pieceHeight }} />
        </Press>
      ) : (
        <Type variant="small" center color={tones.ink2}>No {label.toLowerCase()}</Type>
      )}
    </Animated.View>
  );
});

const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center' } });
