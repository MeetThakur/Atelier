import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SEASON_ICONS, seasons } from '../constants';
import { formatSeason } from '../lib/format';
import type { Season } from '../types';
import { useTheme, fonts, shapes, type Palette } from '../theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  selectedSeason: Season | 'All';
  onSeasonChange: (season: Season | 'All') => void;
  resultCount: number;
};

const options = ['All', ...seasons] as const;

export function FilterModal({ visible, onClose, selectedSeason, onSeasonChange, resultCount }: Props) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const styles = makeStyles(c);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 18) }]}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>Filter by season</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close season filter"
              onPress={onClose}
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={21} color={c.onSurface} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {options.map((season) => {
              const selected = selectedSeason === season;
              return (
                <Pressable
                  key={season}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    onSeasonChange(season);
                  }}
                  style={({ pressed }) => [styles.option, selected && styles.selected, pressed && styles.pressed]}
                >
                  <Ionicons
                    name={season === 'All' ? 'grid-outline' : SEASON_ICONS[season]}
                    size={18}
                    color={selected ? "#111111" : c.onSurfaceVariant}
                  />
                  <Text style={[styles.optionText, selected && styles.selectedText]}>
                    {season === 'All' ? 'Any season' : formatSeason(season)}
                  </Text>
                  {selected && <Ionicons name="checkmark" size={19} color="#111111" />}
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onClose();
            }}
            style={({ pressed }) => [styles.apply, pressed && styles.pressed]}
          >
            <Text style={styles.applyText}>
              {resultCount === 0 ? 'View results' : `Show ${resultCount} ${resultCount === 1 ? 'piece' : 'pieces'}`}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: c.scrim },
    sheet: {
      backgroundColor: c.surfaceContainerLow,
      borderTopLeftRadius: shapes.xxl,
      borderTopRightRadius: shapes.xxl,
      paddingHorizontal: 20,
      paddingTop: 12,
      maxHeight: '78%',
    },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 },
    title: { fontFamily: fonts.extraBold, color: c.onSurface, fontSize: 32, letterSpacing: -1.3, flexShrink: 1 },
    close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    option: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: c.outline,
    },
    selected: { backgroundColor: c.lime, borderRadius: shapes.lg },
    optionText: { flex: 1, fontFamily: fonts.medium, color: c.onSurface, fontSize: 14 },
    selectedText: { fontFamily: fonts.extraBold, color: '#111111' },
    apply: { minHeight: 52, marginTop: 16, borderRadius: shapes.lg, borderWidth: 2, borderColor: c.ink, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center' },
    applyText: { fontFamily: fonts.extraBold, color: '#111111', fontSize: 15.5 },
    pressed: { opacity: 0.68 },
  });
