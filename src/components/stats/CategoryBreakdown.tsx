import { StyleSheet, Text, View } from 'react-native';
import { useTheme, fonts, type Palette } from '../../theme';
import { seasons } from '../../constants';
import { categoryAppearance, useWardrobeCategories } from '../../lib/categories';
import type { Item, Season } from '../../types';

type Props = {
  items: Item[];
};

export function CategoryBreakdown({ items }: Props) {
  const c = useTheme();
  const styles = makeStyles(c);

  const clothingCategories = useWardrobeCategories();
  const total = items.length;

  const categoryCounts = new Map<string, number>();

  const seasonCounts: Record<Season, number> = {
    'All-Season': 0,
    Spring: 0,
    Summer: 0,
    Fall: 0,
    Winter: 0,
  };

  for (const item of items) {
    categoryCounts.set(item.category, (categoryCounts.get(item.category) ?? 0) + 1);
    const s = item.season || 'All-Season';
    if (seasonCounts[s] !== undefined) {
      seasonCounts[s]++;
    }
  }

  const SEASON_COLORS: Record<Season, { color: string; bg: string }> = {
    'All-Season': { color: c.onSurfaceVariant, bg: c.surfaceVariant },
    Spring: { color: c.seasonSpring, bg: c.seasonSpringBg },
    Summer: { color: c.seasonSummer, bg: c.seasonSummerBg },
    Fall: { color: c.seasonFall, bg: c.seasonFallBg },
    Winter: { color: c.seasonWinter, bg: c.seasonWinterBg },
  };

  const renderRow = (key: string, label: string, count: number, color: string) => {
    const percent = total > 0 ? (count / total) * 100 : 0;
    return (
      <View key={key} style={styles.row}>
        <View style={styles.rowHead}>
          <View style={[styles.swatch, { backgroundColor: color }]} />
          <Text style={styles.rowName} numberOfLines={1}>{label.toUpperCase()}</Text>
          <Text style={styles.rowCount}>{String(count).padStart(2, '0')}</Text>
          <Text style={styles.rowPercent}>{`${Math.round(percent)}%`.padStart(4, ' ')}</Text>
        </View>
        <View style={styles.tape}>
          {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((tick) => (
            <View key={tick} style={[styles.tapeTick, { left: `${tick}%` }, tick === 50 && styles.tapeTickMid]} />
          ))}
          <View style={[styles.tapeFill, { width: `${percent}%`, backgroundColor: color }]} />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.kicker}>CUT BY CATEGORY</Text>
        <Text accessibilityRole="header" style={styles.title}>Balance</Text>
        <View style={styles.list}>
          {clothingCategories.map((cat) => renderRow(cat, cat, categoryCounts.get(cat) ?? 0, categoryAppearance(cat, c).color))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.kicker}>CUT BY SEASON</Text>
        <Text accessibilityRole="header" style={styles.title}>Rotation</Text>
        <View style={styles.list}>
          {seasons.map((s) => renderRow(s, s, seasonCounts[s], SEASON_COLORS[s].color))}
        </View>
      </View>
    </View>
  );
}

function makeStyles(c: Palette) {
  return StyleSheet.create({
    container: { gap: 30, marginBottom: 30 },
    section: {},
    kicker: { fontFamily: fonts.monoMedium, fontSize: 10, letterSpacing: 1.6, color: c.accent, marginBottom: 2 },
    title: { fontFamily: fonts.editorial, fontSize: 34, lineHeight: 40, color: c.onSurface, marginBottom: 8 },
    list: { borderTopWidth: 1, borderColor: c.onSurface },
    row: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.outline, gap: 9 },
    rowHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    swatch: { width: 8, height: 8, borderRadius: 1 },
    rowName: { flex: 1, fontFamily: fonts.monoMedium, fontSize: 11, letterSpacing: 1.1, color: c.onSurface },
    rowCount: { fontFamily: fonts.editorial, fontSize: 20, lineHeight: 22, color: c.onSurface },
    rowPercent: { width: 38, textAlign: 'right', fontFamily: fonts.mono, fontSize: 10.5, color: c.onSurfaceVariant },
    tape: { height: 6, backgroundColor: c.surfaceVariant, borderRadius: 1, overflow: 'hidden' },
    tapeTick: { position: 'absolute', top: 0, width: StyleSheet.hairlineWidth, height: 3, backgroundColor: c.outline },
    tapeTickMid: { height: 6 },
    tapeFill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  });
}
