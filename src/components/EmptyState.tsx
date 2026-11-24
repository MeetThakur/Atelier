import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { AtelierMark } from './AtelierMark';
import { BrutalButton, Sticker } from './Brutal';
import { useEntranceMotion } from '../hooks/useMotion';
import { useTheme, brutal, fonts, shapes, type Palette } from '../theme';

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
        <View style={[styles.card, styles.backCard]} />
        <View style={[styles.card, styles.midCard]} />
        <View style={[styles.card, styles.frontCard]}>
          <AtelierMark size={70} color="#111111" />
        </View>
        <Sticker label="start here!" tone="paper" rotate={-10} style={styles.sticker} />
      </View>

      <Text accessibilityRole="header" style={styles.title}>Your closet is empty</Text>
      <Text style={styles.subtitle}>Snap your first piece and start styling. Everything stays on this phone.</Text>

      <View style={styles.actions}>
        <BrutalButton
          label="Take a photo"
          icon="camera"
          stretch
          busy={selecting === 'camera'}
          disabled={selecting !== null && selecting !== 'camera'}
          onPress={() => onSelect('camera')}
        />
        <BrutalButton
          label="Choose from library"
          icon="images"
          tone="paper"
          stretch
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
      maxWidth: 360,
      paddingTop: 24,
      paddingBottom: 36,
    },
    illustration: { width: 240, height: 210, marginBottom: 26 },
    card: {
      position: 'absolute',
      width: 128,
      height: 150,
      borderRadius: shapes.xl,
      borderWidth: brutal.border,
      borderColor: c.ink,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backCard: { left: 22, top: 30, backgroundColor: c.pink, transform: [{ rotate: '-12deg' }] },
    midCard: { left: 92, top: 22, backgroundColor: c.catDressesBg, transform: [{ rotate: '10deg' }] },
    frontCard: {
      left: 56,
      top: 34,
      backgroundColor: c.lime,
      transform: [{ rotate: '-2deg' }],
      shadowColor: c.shadow,
      shadowOffset: { width: 5, height: 5 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 0,
    },
    sticker: { position: 'absolute', right: 0, top: 6 },
    title: {
      fontFamily: fonts.extraBold,
      fontSize: 38,
      letterSpacing: -1.8,
      lineHeight: 40,
      textAlign: 'center',
      color: c.onSurface,
    },
    subtitle: {
      fontFamily: fonts.medium,
      fontSize: 15,
      lineHeight: 21,
      textAlign: 'center',
      color: c.onSurfaceVariant,
      marginTop: 10,
      maxWidth: 290,
    },
    actions: { width: '100%', gap: 12, marginTop: 28 },
    noMatches: { alignItems: 'flex-start', paddingVertical: 36 },
    noMatchesTitle: { fontFamily: fonts.extraBold, fontSize: 30, letterSpacing: -1.2, color: c.onSurface },
    message: { fontFamily: fonts.medium, fontSize: 14.5, color: c.onSurfaceVariant, marginTop: 6 },
    reset: {
      height: 40,
      justifyContent: 'center',
      marginTop: 14,
      paddingHorizontal: 14,
      borderRadius: shapes.full,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.lime,
    },
    resetLabel: { fontFamily: fonts.extraBold, fontSize: 14, color: '#111111' },
    pressed: { opacity: 0.7 },
  });
