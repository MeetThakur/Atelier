import { StyleSheet, Text, View } from 'react-native';
import { useTheme, brutal, fonts, shapes, type Palette } from '../../theme';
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
    'All-Season': { color: c.lime, bg: c.goldContainer },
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
          <Text style={styles.rowName} numberOfLines={1}>{label}</Text>
          <Text style={styles.rowCount}>{count}</Text>
          <Text style={styles.rowPercent}>{Math.round(percent)}%</Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.max(percent, count > 0 ? 6 : 0)}%`, backgroundColor: color }]} />
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View>
        <Text accessibilityRole="header" style={styles.title}>Closet balance</Text>
        <View style={styles.card}>
          {clothingCategories.map((cat) => renderRow(cat, cat, categoryCounts.get(cat) ?? 0, categoryAppearance(cat, c).color))}
        </View>
      </View>

      <View>
        <Text accessibilityRole="header" style={styles.title}>Season rotation</Text>
        <View style={styles.card}>
          {seasons.map((s) => renderRow(s, s, seasonCounts[s], SEASON_COLORS[s].color))}
        </View>
      </View>
    </View>
  );
}

function makeStyles(c: Palette) {
  return StyleSheet.create({
    container: { gap: 28, marginBottom: 30 },
    title: { fontFamily: fonts.extraBold, fontSize: 28, letterSpacing: -1.1, color: c.onSurface, marginBottom: 12 },
    card: {
      borderWidth: brutal.border,
      borderColor: c.ink,
      borderRadius: shapes.xxl,
      backgroundColor: c.cardBg,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    row: { paddingVertical: 10, gap: 8 },
    rowHead: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
    rowName: { flex: 1, fontFamily: fonts.bold, fontSize: 15, color: c.onSurface },
    rowCount: { fontFamily: fonts.extraBold, fontSize: 17, color: c.onSurface },
    rowPercent: { width: 40, textAlign: 'right', fontFamily: fonts.medium, fontSize: 12.5, color: c.onSurfaceVariant },
    track: {
      height: 14,
      borderRadius: shapes.full,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.surfaceVariant,
      overflow: 'hidden',
    },
    fill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRightWidth: brutal.border, borderColor: c.ink },
  });
}
