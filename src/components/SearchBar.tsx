import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, fonts, type Palette } from '../theme';

type Props = {
  value: string;
  onChange: (text: string) => void;
};

export function SearchBar({ value, onChange }: Props) {
  const c = useTheme();
  const styles = makeStyles(c);

  return (
    <View style={styles.wrap}>
      <Ionicons name="search-outline" size={17} color={c.onSurface} style={styles.icon} />
      <TextInput
        autoFocus
        value={value}
        onChangeText={onChange}
        accessibilityLabel="Search wardrobe pieces"
        placeholder="Search by name, category, season"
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
      height: 46,
      gap: 10,
      marginTop: 6,
      paddingHorizontal: 2,
      borderBottomWidth: 1,
      borderColor: c.onSurface,
    },
    icon: {
      marginTop: 1,
    },
    input: {
      flex: 1,
      fontFamily: fonts.regular,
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
