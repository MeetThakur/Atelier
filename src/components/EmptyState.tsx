import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AtelierMark } from './AtelierMark';
import { StitchButton } from './StitchButton';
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
        <View style={styles.sheet}>
          <View style={styles.grain} />
          <View style={styles.pattern}>
            <View style={[styles.notch, styles.notchTop]} />
            <View style={[styles.notch, styles.notchLeft]} />
            <View style={[styles.notch, styles.notchRight]} />
            <AtelierMark size={56} color={c.onSurface} />
            <Text style={styles.patternLabel}>PIECE Nº 001</Text>
          </View>
          <View style={styles.scissors}>
            <Ionicons name="cut-outline" size={18} color={c.accent} />
          </View>
        </View>
      </View>

      <Text style={styles.kicker}>NOTHING ON THE RAIL — YET</Text>
      <Text accessibilityRole="header" style={styles.title}>An empty atelier</Text>
      <Text style={styles.subtitle}>Photograph a piece to begin your archive. Everything stays on this device.</Text>

      <View style={styles.actions}>
        <StitchButton
          label="Take a photo"
          icon="camera-outline"
          busy={selecting === 'camera'}
          disabled={selecting !== null && selecting !== 'camera'}
          onPress={() => onSelect('camera')}
        />
        <StitchButton
          label="Choose from library"
          icon="images-outline"
          variant="outline"
          accessibilityHint="Choose up to eight photos"
          busy={selecting === 'library'}
          disabled={selecting !== null && selecting !== 'library'}
          onPress={() => onSelect('library')}
        />
      </View>
    </Animated.View>
  );
}

export function EmptyState({ onClear, noFavorites }: { onClear: () => void; noFavorites: boolean }) {
  const c = useTheme();
  const styles = makeStyles(c);

  return (
    <View style={styles.noMatches}>
      <Text style={styles.kicker}>{noFavorites ? 'NOTHING LOVED YET' : 'NO MATCH ON THE RAIL'}</Text>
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
        <Text style={styles.resetLabel}>CLEAR FILTERS</Text>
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
      maxWidth: 360,
      paddingTop: 24,
      paddingBottom: 36,
    },
    illustration: { width: 220, height: 200, marginBottom: 28, alignItems: 'center', justifyContent: 'center' },
    sheet: {
      width: 190,
      height: 190,
      backgroundColor: c.surfaceContainerLow,
      borderRadius: shapes.sm,
      alignItems: 'center',
      justifyContent: 'center',
      transform: [{ rotate: '-4deg' }],
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.outline,
    },
    grain: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      borderRadius: shapes.sm,
      borderWidth: 10,
      borderColor: c.surfaceContainerLow,
      backgroundColor: c.surface,
      opacity: 0.6,
    },
    pattern: {
      width: 124,
      height: 140,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: c.onSurface,
      borderRadius: 3,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      transform: [{ rotate: '7deg' }],
    },
    notch: { position: 'absolute', width: 8, height: 8, backgroundColor: c.accent, transform: [{ rotate: '45deg' }] },
    notchTop: { top: -5, alignSelf: 'center' },
    notchLeft: { left: -5, top: 60 },
    notchRight: { right: -5, top: 60 },
    patternLabel: { fontFamily: fonts.mono, fontSize: 8.5, letterSpacing: 1.4, color: c.onSurfaceVariant },
    scissors: {
      position: 'absolute',
      top: 18,
      left: 16,
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
      transform: [{ rotate: '-30deg' }],
    },
    kicker: { fontFamily: fonts.monoMedium, fontSize: 10.5, letterSpacing: 1.6, color: c.accent, marginBottom: 8 },
    title: {
      fontFamily: fonts.editorial,
      fontSize: 44,
      letterSpacing: -0.8,
      lineHeight: 48,
      textAlign: 'center',
      color: c.onSurface,
    },
    subtitle: {
      fontFamily: fonts.regular,
      fontSize: 14.5,
      lineHeight: 21,
      textAlign: 'center',
      color: c.onSurfaceVariant,
      marginTop: 8,
      maxWidth: 290,
    },
    actions: { width: '100%', gap: 10, marginTop: 28 },
    noMatches: { alignItems: 'flex-start', paddingVertical: 36 },
    noMatchesTitle: { fontFamily: fonts.editorial, fontSize: 36, lineHeight: 40, color: c.onSurface },
    message: { fontFamily: fonts.regular, fontSize: 14, color: c.onSurfaceVariant, marginTop: 6 },
    reset: { minHeight: 44, justifyContent: 'center', marginTop: 8, borderBottomWidth: 1, borderColor: c.accent, alignSelf: 'flex-start' },
    resetLabel: { fontFamily: fonts.monoMedium, fontSize: 11.5, letterSpacing: 1.2, color: c.accent },
    pressed: { opacity: 0.7 },
  });
