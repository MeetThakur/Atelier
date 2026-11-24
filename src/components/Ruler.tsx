import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, fonts, type Palette } from '../theme';

const TICKS = 90;
const STEP = 6;

type Props = {
  marker?: number | null;
};

export const Ruler = memo(function Ruler({ marker }: Props) {
  const c = useTheme();
  const styles = makeStyles(c);
  const markAt = marker == null ? -1 : Math.max(0, Math.min(TICKS - 1, marker));

  return (
    <View style={styles.strip} accessible={false} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: TICKS }, (_, i) => {
        const major = i % 10 === 0;
        const mid = !major && i % 5 === 0;
        const marked = i === markAt;
        return (
          <View key={i} style={styles.slot}>
            <View
              style={[
                styles.tick,
                major ? styles.major : mid ? styles.mid : styles.minor,
                marked && styles.marked,
              ]}
            />
            {major && i > 0 && <Text style={styles.num}>{i / 10}</Text>}
          </View>
        );
      })}
    </View>
  );
});

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    strip: {
      flexDirection: 'row',
      height: 16,
      overflow: 'hidden',
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: c.onSurface,
    },
    slot: { width: STEP, height: '100%' },
    tick: { width: StyleSheet.hairlineWidth * 2, backgroundColor: c.onSurfaceVariant },
    minor: { height: 3, opacity: 0.55 },
    mid: { height: 6, opacity: 0.8 },
    major: { height: 9, backgroundColor: c.onSurface },
    marked: { height: 12, width: 2, backgroundColor: c.accent, opacity: 1 },
    num: {
      position: 'absolute',
      left: 3,
      top: 4,
      fontFamily: fonts.mono,
      fontSize: 7.5,
      color: c.onSurfaceVariant,
      includeFontPadding: false,
    },
  });
