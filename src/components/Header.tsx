import { StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme, useThemeMode, fonts, type Palette } from '../theme';
import { ScreenTitle } from './ScreenTitle';
import { BrutalButton, IconSquare } from './Brutal';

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
    { icon: searchActive ? 'close' : 'search', label: searchActive ? 'Close search' : 'Search closet', onPress: onToggleSearch, active: searchActive },
    { icon: 'pricetag-outline', label: 'Manage categories', onPress: onManageCategories, active: false },
    { icon: isDark ? 'sunny-outline' : 'moon-outline', label: isDark ? 'Switch to light mode' : 'Switch to dark mode', onPress: toggleTheme, active: false },
    { icon: 'cloud-download-outline', label: 'Wardrobe backup', onPress: onOpenBackup, active: false },
  ] as const;
  const hasPieces = totalPieces !== null && totalPieces > 0;

  return (
    <View>
      <View style={styles.masthead}>
        <Text style={styles.wordmark}>
          atelier<Text style={styles.star}>*</Text>
        </Text>
        <View style={styles.actions}>
          {actions.filter((action, index) => action.onPress && (hasPieces || index !== 0)).map(({ icon, label, onPress, active }) => (
            <IconSquare
              key={label}
              icon={icon}
              label={label}
              active={active}
              bordered={false}
              onPress={() => {
                void Haptics.selectionAsync();
                onPress?.();
              }}
            />
          ))}
        </View>
      </View>

      {hasPieces && (
        <ScreenTitle
          title="My closet"
          sticker={`${totalPieces} ${totalPieces === 1 ? 'piece' : 'pieces'}!`}
          trailing={onAdd ? (
            <BrutalButton
              label="Add"
              icon="add"
              size="compact"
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
      minHeight: 54,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    wordmark: {
      fontFamily: fonts.extraBold,
      fontSize: 24,
      letterSpacing: -0.8,
      color: c.onSurface,
    },
    star: { color: c.accent },
    actions: { flexDirection: 'row', alignItems: 'center', marginRight: -8 },
  });
