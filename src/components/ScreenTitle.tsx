import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, fonts, type Palette } from '../theme';
import { Ruler } from './Ruler';

type Props = {
  kicker: string;
  title: string;
  trailing?: ReactNode;
  marker?: number | null;
  compact?: boolean;
};

export function ScreenTitle({ kicker, title, trailing, marker, compact }: Props) {
  const c = useTheme();
  const styles = makeStyles(c);

  return (
    <View style={styles.wrap}>
      <View style={styles.kickerRow}>
        <View style={styles.thread} />
        <Text style={styles.kicker} numberOfLines={1}>{kicker.toUpperCase()}</Text>
      </View>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[styles.title, compact && styles.compactTitle]} numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </Text>
        {trailing}
      </View>
      <Ruler marker={marker} />
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    wrap: { paddingTop: 14 },
    kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    thread: { width: 14, height: 2, backgroundColor: c.accent },
    kicker: {
      fontFamily: fonts.monoMedium,
      fontSize: 10.5,
      letterSpacing: 1.6,
      color: c.onSurfaceVariant,
      flexShrink: 1,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: 12,
      paddingBottom: 6,
    },
    title: {
      flexShrink: 1,
      fontFamily: fonts.editorial,
      fontSize: 58,
      lineHeight: 64,
      letterSpacing: -1,
      color: c.onSurface,
      includeFontPadding: false,
    },
    compactTitle: { fontSize: 46, lineHeight: 52 },
  });
