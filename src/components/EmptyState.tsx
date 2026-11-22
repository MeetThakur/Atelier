import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AtelierMark } from './AtelierMark';
import { useEntranceMotion } from '../hooks/useMotion';
import { useTheme, fonts, shapes, type Palette } from '../theme';

export type PhotoSource = 'camera' | 'library';

type EmptyArchiveProps = {
  selecting: PhotoSource | null;
  motionEnabled: boolean;
  onSelect: (source: PhotoSource) => void;
};

export function EmptyArchive({ selecting, onSelect, motionEnabled }: EmptyArchiveProps) {
  const c = useTheme();
  const styles = makeStyles(c);
  const entrance = useEntranceMotion(motionEnabled, 10);

  return (
    <Animated.View style={[styles.emptyArchive, entrance]}>
      <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.illustration}>
        <View style={[styles.frame, styles.backFrame]} />
        <View style={[styles.frame, styles.frontFrame]}>
          <View style={[styles.corner, styles.topLeft]} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />
          <AtelierMark size={61} color={c.accent} />
        </View>
      </View>

      <Text accessibilityRole="header" style={styles.title}>Add your first piece</Text>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: selecting !== null, busy: selecting === 'camera' }}
          disabled={selecting !== null}
          onPress={() => onSelect('camera')}
          style={({ pressed }) => [styles.button, styles.cameraButton, (pressed || selecting === 'camera') && styles.pressed, pressed && motionEnabled && styles.compress]}
        >
          {selecting === 'camera' ? <ActivityIndicator color={c.onAccent} /> : (
            <Ionicons name="camera-outline" size={22} color={c.onAccent} />
          )}
          <Text style={styles.cameraLabel}>Take a photo</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityHint="Choose up to eight photos"
          accessibilityState={{ disabled: selecting !== null, busy: selecting === 'library' }}
          disabled={selecting !== null}
          onPress={() => onSelect('library')}
          style={({ pressed }) => [styles.button, styles.libraryButton, (pressed || selecting === 'library') && styles.pressed, pressed && motionEnabled && styles.compress]}
        >
          {selecting === 'library' ? <ActivityIndicator color={c.onSurface} /> : (
            <Ionicons name="images-outline" size={21} color={c.onSurface} />
          )}
          <Text style={styles.libraryLabel}>Choose from library</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

export function EmptyState({ onClear, noFavorites }: { onClear: () => void; noFavorites: boolean }) {
  const c = useTheme();
  const styles = makeStyles(c);

  return (
    <View style={styles.noMatches}>
      <Text accessibilityRole="header" style={styles.noMatchesTitle}>{noFavorites ? 'No favorites yet' : 'No matching pieces'}</Text>
      <Text style={styles.message}>{noFavorites ? 'Tap the heart on any piece to favorite it.' : 'Try a different search or clear your filters.'}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          void Haptics.selectionAsync();
          onClear();
        }}
        style={({ pressed }) => [styles.reset, pressed && styles.pressed]}
      >
        <Text style={styles.resetLabel}>Clear filters</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    emptyArchive: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      alignSelf: 'center',
      width: '100%',
      maxWidth: 340,
      paddingTop: 24,
      paddingBottom: 36,
    },
    illustration: { width: 198, height: 167, marginBottom: 26 },
    frame: {
      position: 'absolute',
      width: 112,
      height: 132,
      borderRadius: shapes.lg,
      borderWidth: 1,
      borderColor: c.outline,
    },
    backFrame: { left: 33, top: 17, transform: [{ rotate: '-14deg' }], backgroundColor: c.imageBg },
    frontFrame: {
      left: 65,
      top: 14,
      transform: [{ rotate: '9deg' }],
      backgroundColor: c.accentContainer,
      alignItems: 'center',
      justifyContent: 'center',
    },
    corner: { position: 'absolute', width: 13, height: 13, borderColor: c.accent },
    topLeft: { left: 12, top: 12, borderTopWidth: 1, borderLeftWidth: 1 },
    topRight: { right: 12, top: 12, borderTopWidth: 1, borderRightWidth: 1 },
    bottomLeft: { left: 12, bottom: 12, borderBottomWidth: 1, borderLeftWidth: 1 },
    bottomRight: { right: 12, bottom: 12, borderBottomWidth: 1, borderRightWidth: 1 },
    title: {
      fontFamily: fonts.displaySemiBold,
      fontSize: 30,
      letterSpacing: -0.65,
      lineHeight: 37,
      textAlign: 'center',
      color: c.onSurface,
    },
    actions: { width: '100%', gap: 10, marginTop: 22 },
    button: {
      minHeight: 54,
      borderRadius: shapes.lg,
      paddingVertical: 12,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
    },
    cameraButton: { backgroundColor: c.accent },
    libraryButton: { borderWidth: 1, borderColor: c.outline },
    cameraLabel: { fontFamily: fonts.semiBold, fontSize: 15, color: c.onAccent, flexShrink: 1 },
    libraryLabel: { fontFamily: fonts.semiBold, fontSize: 15, color: c.onSurface, flexShrink: 1 },
    noMatches: { alignItems: 'flex-start', paddingVertical: 30 },
    noMatchesTitle: { fontFamily: fonts.displaySemiBold, fontSize: 24, color: c.onSurface },
    message: { fontFamily: fonts.regular, fontSize: 14, color: c.onSurfaceVariant, marginTop: 5 },
    reset: { minHeight: 44, justifyContent: 'center', marginTop: 8 },
    resetLabel: { fontFamily: fonts.semiBold, fontSize: 14, color: c.accent },
    pressed: { opacity: 0.7 },
    compress: { transform: [{ scale: 0.98 }] },
  });
