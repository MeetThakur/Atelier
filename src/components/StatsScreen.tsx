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
import { ScreenTitle } from './ScreenTitle';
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
        <ScreenTitle
          kicker={`Wear journal — ${totalWears} ${totalWears === 1 ? 'wear' : 'wears'} logged`}
          title="Journal"
          marker={Math.min(totalWears, 89)}
        />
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
        <Text style={styles.sectionKicker}>THE LEDGER</Text>
        <Text accessibilityRole="header" style={styles.summaryTitle}>At a glance</Text>
        <View style={styles.ledger}>
          {[
            { label: 'Pieces', value: String(totalItems), note: 'on the rail' },
            { label: 'Loved', value: String(favoriteCount), note: `${favoritePercent}% of archive` },
            { label: 'Wears', value: String(totalWears), note: 'logged' },
            { label: 'Looks', value: String(potentialLooks), note: 'possible' },
          ].map(({ label, value, note }, index) => (
            <View key={label} style={[styles.ledgerCell, index % 2 === 1 && styles.ledgerCellRight, index > 1 && styles.ledgerCellBottom]}>
              <Text style={styles.summaryLabel}>{label.toUpperCase()}</Text>
              <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
              <Text style={styles.summaryNote}>{note}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Most Worn Pieces Spotlight (Below Calendar) */}
      {mostWornPieces.length > 0 && (
        <View style={styles.spotlightCard}>
          <Text style={styles.sectionKicker}>ON REPEAT</Text>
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
                    <Text style={styles.rankBadgeText}>Nº {index + 1}</Text>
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
                    {`${piece.effectiveWearCount} ${piece.effectiveWearCount === 1 ? 'wear' : 'wears'}`.toUpperCase()}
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
    header: { paddingBottom: 14 },
    summary: { marginBottom: 30 },
    sectionKicker: { fontFamily: fonts.monoMedium, fontSize: 10, letterSpacing: 1.6, color: c.accent, marginBottom: 2 },
    summaryTitle: { fontFamily: fonts.editorial, fontSize: 34, lineHeight: 40, color: c.onSurface, marginBottom: 10 },
    ledger: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: c.onSurface,
    },
    ledgerCell: { width: '50%', paddingVertical: 14, paddingRight: 12 },
    ledgerCellRight: { paddingLeft: 14, borderLeftWidth: StyleSheet.hairlineWidth, borderColor: c.outline },
    ledgerCellBottom: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.outline },
    summaryLabel: { fontFamily: fonts.monoMedium, color: c.onSurfaceVariant, fontSize: 10, letterSpacing: 1.3 },
    summaryValue: { fontFamily: fonts.editorial, color: c.onSurface, fontSize: 44, lineHeight: 50, fontVariant: ['tabular-nums'] },
    summaryNote: { fontFamily: fonts.regular, color: c.onSurfaceVariant, fontSize: 12 },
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
      height: 140,
      backgroundColor: c.imageBg,
      borderRadius: shapes.sm,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      overflow: 'hidden',
    },
    rankBadge: {
      position: 'absolute',
      top: 8,
      left: 8,
      zIndex: 2,
    },
    rankBadgeText: {
      fontFamily: fonts.monoMedium,
      fontSize: 9.5,
      letterSpacing: 0.8,
      color: c.accent,
    },
    stapleImg: {
      width: '85%',
      height: '85%',
    },
    stapleName: {
      fontFamily: fonts.medium,
      fontSize: 13,
      color: c.onSurface,
      marginTop: 8,
    },
    wearBadge: {
      marginTop: 3,
    },
    wearBadgeText: {
      fontFamily: fonts.mono,
      fontSize: 9.5,
      letterSpacing: 0.9,
      color: c.onSurfaceVariant,
    },
  });
}
