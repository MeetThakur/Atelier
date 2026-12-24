import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Role } from '../lib/roles';
import { tonesFrom } from '../lib/tones';
import { space, useThemeMode } from '../theme';
import { Button, IconButton } from '../ui/Button';
import { Silhouette } from '../ui/Silhouette';
import { Stage } from '../ui/Stage';
import { Type } from '../ui/Type';

const SCENES: { color: string; top: Role; low: Role }[] = [
  { color: '#2F6DB5', top: 'top', low: 'bottom' },
  { color: '#B4502E', top: 'full', low: 'shoes' },
  { color: '#2F7A4F', top: 'top', low: 'bottom' },
  { color: '#8C2F4B', top: 'full', low: 'extra' },
  { color: '#C79A1E', top: 'top', low: 'bottom' },
];

export function Welcome({ onPhotos, onOpenSettings }: { onPhotos: (source: 'camera' | 'library') => void; onOpenSettings: () => void }) {
  const { isDark } = useThemeMode();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [scene, setScene] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const timer = setInterval(() => setScene((current) => (current + 1) % SCENES.length), 3200);
    return () => clearInterval(timer);
  }, [reduced]);

  const { color, top, low } = SCENES[scene];
  const tones = tonesFrom(color, isDark);
  const figure = Math.min(height * 0.4, 380);

  return (
    <View style={styles.flex}>
      <Stage color={tones.stage} originY={0.36} />
      <View style={[styles.bar, { top: insets.top + 6 }]}>
        <Type variant="heading" color={tones.ink}>Atelier</Type>
        <IconButton icon="settings" label="Settings" color={tones.ink} onPress={onOpenSettings} style={styles.more} />
      </View>
      <View style={[styles.figure, { top: insets.top + 66, height: figure }]}>
        <Animated.View key={scene} entering={FadeInUp.duration(620).reduceMotion(ReduceMotion.System)} exiting={FadeOutUp.duration(260).reduceMotion(ReduceMotion.System)} style={styles.center}>
          <Silhouette role={top} width={width * 0.56} height={top === 'full' ? figure * 0.76 : figure * 0.42} color={tones.shape} />
          <View style={styles.gap}>
            <Silhouette role={low} width={low === 'bottom' ? width * 0.42 : width * 0.32} height={low === 'bottom' ? figure * 0.56 : figure * 0.2} color={tones.shape} />
          </View>
        </Animated.View>
      </View>
      <View style={[styles.copy, { bottom: Math.max(insets.bottom, 12) + 92 }]}>
        <Type variant="hero" color={tones.ink}>Your closet,{'\n'}in your hand.</Type>
        <Type color={tones.ink2} style={styles.body}>Photograph a few things you wear. Atelier lifts each one off its background, then you swipe to put outfits together.</Type>
        <View style={styles.actions}>
          <Button label="Take photos" icon="camera" ink={tones.ink} style={styles.flex} onPress={() => onPhotos('camera')} />
          <Button label="Choose photos" tone="veil" ink={tones.ink} style={styles.flex} onPress={() => onPhotos('library')} />
        </View>
        <Type variant="small" color={tones.ink2} style={styles.note}>Your clothes stay on this phone. No account.</Type>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: { position: 'absolute', left: space.gutter, right: space.gutter, zIndex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  more: { marginRight: -12 },
  figure: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  center: { alignItems: 'center' },
  gap: { marginTop: 6 },
  copy: { position: 'absolute', left: space.gutter, right: space.gutter },
  body: { marginTop: 14, maxWidth: 340 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 24 },
  note: { marginTop: 14 },
});
