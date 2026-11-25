import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SEASON_ICONS, seasons } from '../constants';
import { formatSeason } from '../lib/format';
import type { Season } from '../types';
import { useTheme, brutal, fonts, shapes, type Palette } from '../theme';
import { BrutalButton } from './Brutal';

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
              hitSlop={8}
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={20} color={c.onSurface} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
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

          <BrutalButton
            label={resultCount === 0 ? 'View results' : `Show ${resultCount} ${resultCount === 1 ? 'piece' : 'pieces'}`}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onClose();
            }}
            stretch
            style={styles.apply}
          />
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: c.scrim },
    sheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: shapes.xxl,
      borderTopRightRadius: shapes.xxl,
      borderWidth: brutal.border,
      borderBottomWidth: 0,
      borderColor: c.ink,
      paddingHorizontal: 20,
      paddingTop: 20,
      maxHeight: '78%',
    },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 14 },
    title: { fontFamily: fonts.extraBold, color: c.onSurface, fontSize: 30, letterSpacing: -1.2, flexShrink: 1 },
    close: {
      width: 38,
      height: 38,
      borderRadius: 19,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.cardBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    list: { gap: 8 },
    option: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: shapes.lg,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.cardBg,
    },
    selected: { backgroundColor: c.lime, borderColor: '#111111' },
    optionText: { flex: 1, fontFamily: fonts.bold, color: c.onSurface, fontSize: 15 },
    selectedText: { fontFamily: fonts.extraBold, color: '#111111' },
    apply: { marginTop: 16 },
    pressed: { opacity: 0.75 },
  });
