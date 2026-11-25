import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, fonts, type Palette } from '../theme';
import { Sticker } from './Brutal';

type Props = {
  title: string;
  sticker?: string;
  stickerTone?: 'pink' | 'lime';
  trailing?: ReactNode;
  compact?: boolean;
};

export function ScreenTitle({ title, sticker, stickerTone = 'pink', trailing, compact }: Props) {
  const c = useTheme();
  const styles = makeStyles(c);

  return (
    <View style={[styles.row, compact && styles.compactRow]}>
      <View style={styles.titleWrap}>
        <Text accessibilityRole="header" style={[styles.title, compact && styles.compact]} numberOfLines={1} adjustsFontSizeToFit>
          {title}
        </Text>
        {sticker ? <Sticker label={sticker} tone={stickerTone} rotate={-7} style={styles.sticker} /> : null}
      </View>
      {trailing}
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: 12,
      paddingTop: 26,
      paddingBottom: 16,
    },
    titleWrap: { flexShrink: 1, paddingRight: 8 },
    title: {
      fontFamily: fonts.extraBold,
      fontSize: 54,
      lineHeight: 56,
      letterSpacing: -2.6,
      color: c.onSurface,
      includeFontPadding: false,
    },
    compact: { fontSize: 40, lineHeight: 44, letterSpacing: -1.8 },
    compactRow: { paddingTop: 22, paddingBottom: 10 },
    sticker: { position: 'absolute', right: -22, top: -26 },
  });
