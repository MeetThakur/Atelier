import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, brutal, fonts, shapes, type Palette } from '../theme';

type Props = {
  value: string;
  onChange: (text: string) => void;
};

export function SearchBar({ value, onChange }: Props) {
  const c = useTheme();
  const styles = makeStyles(c);

  return (
    <View style={styles.wrap}>
      <Ionicons name="search" size={18} color={c.onSurface} style={styles.icon} />
      <TextInput
        autoFocus
        value={value}
        onChangeText={onChange}
        accessibilityLabel="Search wardrobe pieces"
        placeholder="Find a piece…"
        placeholderTextColor={c.onSurfaceVariant}
        style={styles.input}
        returnKeyType="search"
        clearButtonMode="never"
      />
      {!!value && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => onChange('')}
          hitSlop={10}
          style={({ pressed }) => [styles.clearButton, pressed && styles.pressed]}
        >
          <Ionicons name="close-circle" size={18} color={c.onSurfaceVariant} />
        </Pressable>
      )}
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    wrap: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 48,
      gap: 10,
      marginBottom: 12,
      paddingHorizontal: 14,
      borderRadius: shapes.lg,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.cardBg,
    },
    icon: {
      marginTop: 1,
    },
    input: {
      flex: 1,
      fontFamily: fonts.medium,
      color: c.onSurface,
      fontSize: 15,
      height: '100%',
    },
    clearButton: {
      padding: 4,
    },
    pressed: {
      opacity: 0.6,
    },
  });
