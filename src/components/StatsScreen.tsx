import { useEffect, useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import type { DailyLogEntry, Item } from '../types';
import { itemDisplayName } from '../lib/format';
import { loadDailyLogs, saveDailyLogs } from '../lib/storage';
import { useTheme, fonts, shapes, type Palette } from '../theme';
import { WearCalendar } from './stats/WearCalendar';
import { CategoryBreakdown } from './stats/CategoryBreakdown';
import { CapsuleInsights } from './stats/CapsuleInsights';
import { LogWearModal } from './stats/LogWearModal';

type Props = {
  items: Item[];
  onSyncDailyWear?: (
    dateKey: string,
    newPieceIds: string[],
    prevPieceIds: string[]
  ) => void;
};

function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function StatsScreen({ items, onSyncDailyWear }: Props) {
  const c = useTheme();
  const styles = makeStyles(c);

  const [dailyLogs, setDailyLogs] = useState<Record<string, DailyLogEntry>>({});
  const [viewDate, setViewDate] = useState(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState(() => formatDateKey(new Date()));
  const [logModalOpen, setLogModalOpen] = useState(false);

  // Load daily logs from storage on mount
  useEffect(() => {
    loadDailyLogs()
      .then(setDailyLogs)
      .catch(() => {});
  }, []);

  // Dynamically compute effective wear counts directly from dailyLogs
  const itemWearCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    for (const log of Object.values(dailyLogs)) {
      if (log && log.pieceIds && Array.isArray(log.pieceIds)) {
        for (const pieceId of log.pieceIds) {
          counts[pieceId] = (counts[pieceId] || 0) + 1;
        }
      }
    }

    return counts;
  }, [dailyLogs]);

  const totalItems = items.length;
  const favoriteCount = items.filter((i) => i.favorite).length;
  const favoritePercent = totalItems > 0 ? Math.round((favoriteCount / totalItems) * 100) : 0;

  // Wear Log Metrics
  const totalWears = useMemo(() => {
    return Object.values(itemWearCounts).reduce((acc, count) => acc + count, 0);
  }, [itemWearCounts]);

  const mostWornPieces = useMemo(() => {
    return items
      .map((piece) => ({
        ...piece,
        effectiveWearCount: itemWearCounts[piece.id] || 0,
      }))
      .filter((piece) => piece.effectiveWearCount > 0)
      .sort((a, b) => b.effectiveWearCount - a.effectiveWearCount)
      .slice(0, 4);
  }, [items, itemWearCounts]);

  const topsCount = items.filter((i) => i.category === 'Tops').length;
  const bottomsCount = items.filter((i) => i.category === 'Bottoms').length;
  const shoesCount = items.filter((i) => i.category === 'Shoes').length;
  const dressesCount = items.filter((i) => i.category === 'Dresses').length;

  const potentialLooks =
    topsCount * bottomsCount * (shoesCount || 1) + dressesCount * (shoesCount || 1);

  const handlePrevMonth = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleGoToToday = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const now = new Date();
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDateKey(formatDateKey(now));
  };

  const handleSaveDailyLog = (pieceIds: string[]) => {
    const prevLog = dailyLogs[selectedDateKey];
    const prevPieceIds = prevLog?.pieceIds || [];

    const updated = { ...dailyLogs };
    if (pieceIds.length > 0) {
      updated[selectedDateKey] = {
        dateKey: selectedDateKey,
        pieceIds,
      };
    } else {
      delete updated[selectedDateKey];
    }
    setDailyLogs(updated);
    void saveDailyLogs(updated);

    if (onSyncDailyWear) {
      onSyncDailyWear(selectedDateKey, pieceIds, prevPieceIds);
    }
  };

  const handleRemoveLog = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const prevLog = dailyLogs[selectedDateKey];
    const prevPieceIds = prevLog?.pieceIds || [];

    const updated = { ...dailyLogs };
    delete updated[selectedDateKey];
    setDailyLogs(updated);
    void saveDailyLogs(updated);

    if (onSyncDailyWear) {
      onSyncDailyWear(selectedDateKey, [], prevPieceIds);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>Wear journal</Text>
      </View>

      <WearCalendar
        viewDate={viewDate}
        selectedDateKey={selectedDateKey}
        mergedDailyLogs={dailyLogs}
        items={items}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
        onGoToToday={handleGoToToday}
        onSelectDate={setSelectedDateKey}
        onOpenLogModal={() => setLogModalOpen(true)}
        onRemoveLog={handleRemoveLog}
      />

      <View style={styles.summary}>
        <Text accessibilityRole="header" style={styles.summaryTitle}>Wardrobe at a glance</Text>
        {[
          { label: 'Pieces', value: totalItems },
          { label: 'Favorites', value: `${favoriteCount} · ${favoritePercent}%` },
          { label: 'Wears logged', value: totalWears },
          { label: 'Possible combinations', value: potentialLooks },
        ].map(({ label, value }) => (
          <View key={label} style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{label}</Text>
            <Text style={styles.summaryValue}>{value}</Text>
          </View>
        ))}
      </View>

      {/* Most Worn Pieces Spotlight (Below Calendar) */}
      {mostWornPieces.length > 0 && (
        <View style={styles.spotlightCard}>
          <Text accessibilityRole="header" style={styles.summaryTitle}>Most worn</Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.spotlightScroll}
          >
            {mostWornPieces.map((piece, index) => (
              <View key={piece.id} style={styles.stapleCard}>
                <View style={styles.stapleImgWrap}>
                  <View style={styles.rankBadge}>
                    <Text style={styles.rankBadgeText}>#{index + 1}</Text>
                  </View>
                  <Image
                    source={{ uri: piece.image }}
                    style={styles.stapleImg}
                    resizeMode="contain"
                  />
                </View>

                <Text style={styles.stapleName} numberOfLines={1}>
                  {itemDisplayName(piece)}
                </Text>

                <View style={styles.wearBadge}>
                  <Text style={styles.wearBadgeText}>
                    {piece.effectiveWearCount} {piece.effectiveWearCount === 1 ? 'wear' : 'wears'}
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Category & Seasonal Breakdown */}
      <CategoryBreakdown items={items} />

      {/* Stylist Insights */}
      <CapsuleInsights items={items} itemWearCounts={itemWearCounts} />

      {/* Log Wear Modal */}
      <LogWearModal
        key={`log-modal-${selectedDateKey}-${logModalOpen}`}
        visible={logModalOpen}
        selectedDateKey={selectedDateKey}
        items={items}
        initialPieceIds={dailyLogs[selectedDateKey]?.pieceIds || []}
        onClose={() => setLogModalOpen(false)}
        onSave={handleSaveDailyLog}
      />
    </ScrollView>
  );
}

function makeStyles(c: Palette) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.surface,
    },
    scrollContent: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, width: '100%', maxWidth: 680, alignSelf: 'center' },
    header: { paddingBottom: 10 },
    title: { fontFamily: fonts.editorial, fontSize: 55, color: c.onSurface, includeFontPadding: false },
    summary: { marginBottom: 26 },
    summaryTitle: { fontFamily: fonts.editorial, fontSize: 32, color: c.onSurface, marginBottom: 8 },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      minHeight: 43,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: c.outline,
      paddingVertical: 6,
    },
    summaryLabel: { fontFamily: fonts.medium, color: c.onSurfaceVariant, fontSize: 13, flexShrink: 1 },
    summaryValue: { fontFamily: fonts.semiBold, color: c.onSurface, fontSize: 15, fontVariant: ['tabular-nums'] },
    spotlightCard: { marginBottom: 24 },
    spotlightScroll: {
      gap: 12,
      paddingVertical: 2,
    },
    stapleCard: {
      width: 128,
    },
    stapleImgWrap: {
      width: '100%',
      height: 110,
      backgroundColor: c.surface,
      borderRadius: shapes.md,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: c.outlineVariant,
    },
    rankBadge: {
      position: 'absolute',
      top: 6,
      left: 6,
      backgroundColor: c.goldContainer,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: shapes.full,
      zIndex: 2,
      borderWidth: 1,
      borderColor: c.outlineVariant,
    },
    rankBadgeText: {
      fontFamily: fonts.bold,
      fontSize: 9,
      color: c.gold,
    },
    stapleImg: {
      width: '85%',
      height: '85%',
    },
    stapleName: {
      fontFamily: fonts.semiBold,
      fontSize: 12,
      color: c.onSurface,
      marginTop: 8,
      textAlign: 'center',
    },
    wearBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: shapes.full,
      backgroundColor: c.goldContainer,
      marginTop: 8,
    },
    wearBadgeText: {
      fontFamily: fonts.bold,
      fontSize: 10,
      color: c.gold,
    },
  });
}
