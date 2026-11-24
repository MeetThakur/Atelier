import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme, useThemeMode, fonts, type Palette } from '../theme';
import { ScreenTitle } from './ScreenTitle';
import { StitchButton } from './StitchButton';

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
    { icon: 'pricetag-outline', label: 'Manage categories', onPress: onManageCategories },
    { icon: isDark ? 'sunny-outline' : 'moon-outline', label: isDark ? 'Switch to light mode' : 'Switch to dark mode', onPress: toggleTheme },
    { icon: 'archive-outline', label: 'Wardrobe backup', onPress: onOpenBackup },
  ] as const;
  const hasPieces = totalPieces !== null && totalPieces > 0;
  const count = String(totalPieces ?? 0).padStart(3, '0');

  return (
    <View>
      <View style={styles.masthead}>
        <View style={styles.brand}>
          <Text style={styles.wordmark}>Atelier</Text>
          <View style={styles.dot} />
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
              <Ionicons name={icon} size={20} color={c.onSurface} />
            </Pressable>
          ))}
        </View>
      </View>

      {hasPieces && (
        <ScreenTitle
          kicker={`Nº ${count} — The archive`}
          title="Archive"
          marker={totalPieces}
          trailing={onAdd ? (
            <StitchButton
              label="Add"
              icon="add"
              size="compact"
              style={styles.add}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onAdd();
              }}
            />
          ) : undefined}
        />
      )}
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    masthead: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    brand: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, flexShrink: 1 },
    wordmark: {
      fontFamily: fonts.editorialItalic,
      fontSize: 30,
      letterSpacing: -0.4,
      color: c.onSurface,
      includeFontPadding: false,
    },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.accent, marginBottom: 7 },
    actions: { flexDirection: 'row', alignItems: 'center', marginRight: -10 },
    iconButton: { width: 42, height: 44, alignItems: 'center', justifyContent: 'center' },
    add: { marginBottom: 10 },
    pressed: { opacity: 0.55 },
  });
