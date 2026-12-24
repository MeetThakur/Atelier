import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { space, useTheme } from '../theme';
import type { AppTab } from '../types';
import { IconButton } from './Button';
import { Press } from './Press';
import { useSheetOpen } from './sheetStore';
import { Type } from './Type';

const TABS: { id: AppTab; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'closet', label: 'Closet' },
  { id: 'looks', label: 'Looks' },
  { id: 'diary', label: 'Diary' },
];

export function TabBar({ active, onChange, onAdd }: { active: AppTab; onChange: (tab: AppTab) => void; onAdd: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const cell = Math.max(0, (width - 10) / TABS.length);
  const index = TABS.findIndex((tab) => tab.id === active);
  const position = useSharedValue(index);
  const covered = useSheetOpen();
  const away = useSharedValue(0);

  useEffect(() => {
    away.set(withTiming(covered ? 1 : 0, { duration: reduced ? 0 : 220, easing: Easing.bezier(0.22, 1, 0.36, 1) }));
  }, [covered, away, reduced]);

  useEffect(() => {
    position.set(withTiming(index, { duration: reduced ? 0 : 300, easing: Easing.bezier(0.22, 1, 0.36, 1) }));
  }, [index, position, reduced]);

  const marker = useAnimatedStyle(() => ({ transform: [{ translateX: position.get() * cell }] }), [cell]);
  const slide = useAnimatedStyle(() => ({ opacity: 1 - away.get(), transform: [{ translateY: away.get() * 120 }] }));

  return (
    <Animated.View pointerEvents={covered ? 'none' : 'box-none'} style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) }, slide]}>
      <View accessibilityRole="tablist" onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)} style={[styles.bar, styles.float, { backgroundColor: c.bar }]}>
        {width > 0 && <Animated.View style={[styles.marker, { width: cell, backgroundColor: c.barActive }, marker]} />}
        {TABS.map((tab) => {
          const selected = tab.id === active;
          return (
            <Press
              key={tab.id}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected }}
              onPress={() => {
                if (selected) return;
                void Haptics.selectionAsync();
                onChange(tab.id);
              }}
              style={styles.tab}
            >
              <Type variant="label" color={selected ? c.onBarActive : c.barInk} maxFontSizeMultiplier={1.15} numberOfLines={1}>{tab.label}</Type>
            </Press>
          );
        })}
      </View>
      <IconButton icon="plus" label="Add pieces" size={60} color={c.barActive} background={c.bar} onPress={onAdd} style={styles.float} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.gutter - 4, right: space.gutter - 4, flexDirection: 'row', gap: 8, zIndex: 10 },
  bar: { flex: 1, height: 60, borderRadius: 30, padding: 5, flexDirection: 'row' },
  float: Platform.select({ ios: { shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } }, default: { elevation: 8 } }),
  marker: { position: 'absolute', left: 5, top: 5, bottom: 5, borderRadius: 25 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
