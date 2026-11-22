import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme, useThemeMode, fonts, shapes, type Palette } from '../theme';
import { AtelierMark } from './AtelierMark';

type Props = {
  totalPieces: number | null;
  searchActive: boolean;
  onToggleSearch: () => void;
  onOpenBackup: () => void;
  onManageCategories?: () => void;
  onAdd?: () => void;
};

export function Header({ totalPieces, searchActive, onToggleSearch, onOpenBackup, onManageCategories, onAdd }: Props) {
  const c = useTheme();
  const { isDark, toggleTheme } = useThemeMode();
  const styles = makeStyles(c);

  const actions = [
    { icon: searchActive ? 'close' : 'search-outline', label: searchActive ? 'Close search' : 'Search archive', onPress: onToggleSearch },
    { icon: 'pricetags-outline', label: 'Manage categories', onPress: onManageCategories },
    { icon: isDark ? 'sunny-outline' : 'moon-outline', label: isDark ? 'Switch to light mode' : 'Switch to dark mode', onPress: toggleTheme },
    { icon: 'download-outline', label: 'Wardrobe backup', onPress: onOpenBackup },
  ] as const;
  const hasPieces = totalPieces !== null && totalPieces > 0;

  return (
    <View>
      <View style={styles.masthead}>
        <View style={styles.brand}>
          <View style={styles.brandBadge}>
            <AtelierMark size={22} color={c.onAccent} />
          </View>
          <Text style={styles.wordmark}>Atelier</Text>
        </View>
        <View style={styles.actions}>
          {actions.filter((action, index) => action.onPress && (hasPieces || index !== 0)).map(({ icon, label, onPress }) => (
            <Pressable
              key={label}
              accessibilityLabel={label}
              accessibilityRole="button"
              onPress={() => {
                void Haptics.selectionAsync();
                onPress?.();
              }}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
              <Ionicons name={icon} size={21} color={c.onSurface} />
            </Pressable>
          ))}
        </View>
      </View>

      {hasPieces && (
        <View style={styles.heading}>
          <View style={styles.headingCopy}>
            <Text accessibilityRole="header" style={styles.title}>Archive</Text>
            <Text style={styles.count}>{totalPieces} {totalPieces === 1 ? 'piece' : 'pieces'}</Text>
          </View>
          {onAdd && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onAdd();
              }}
              style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
            >
              <Ionicons name="add" size={17} color={c.onAccent} />
              <Text style={styles.addLabel}>Add piece</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    masthead: {
      minHeight: 56,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.outline,
    },
    brand: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
    brandBadge: {
      width: 31,
      height: 31,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.accent,
      borderRadius: shapes.md,
    },
    wordmark: {
      fontFamily: fonts.editorialItalic,
      fontSize: 29,
      color: c.accent,
      includeFontPadding: false,
    },
    actions: { flexDirection: 'row', alignItems: 'center' },
    iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    heading: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      paddingTop: 16,
      paddingBottom: 12,
    },
    headingCopy: { flexShrink: 1 },
    title: {
      fontFamily: fonts.displaySemiBold,
      fontSize: 32,
      letterSpacing: -0.7,
      color: c.onSurface,
      includeFontPadding: false,
    },
    count: { fontFamily: fonts.medium, fontSize: 13, color: c.onSurfaceVariant },
    addButton: {
      flexDirection: 'row',
      gap: 5,
      minHeight: 44,
      alignItems: 'center',
      paddingHorizontal: 13,
      borderRadius: 2,
      backgroundColor: c.accent,
    },
    addLabel: { fontFamily: fonts.semiBold, fontSize: 13, color: c.onAccent },
    pressed: { opacity: 0.65 },
  });
