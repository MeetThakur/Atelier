import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, fonts, shapes, type Palette } from '../theme';

type Props = {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'ink' | 'outline' | 'thread';
  size?: 'compact' | 'regular';
  busy?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

export function StitchButton({
  label,
  onPress,
  icon,
  variant = 'ink',
  size = 'regular',
  busy,
  disabled,
  accessibilityHint,
  style,
}: Props) {
  const c = useTheme();
  const styles = makeStyles(c);
  const fg = variant === 'ink' ? c.onPrimary : variant === 'thread' ? c.onAccent : c.onSurface;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        size === 'compact' ? styles.compact : styles.regular,
        styles[variant],
        (pressed || disabled) && styles.pressed,
        style,
      ]}
    >
      <View pointerEvents="none" style={[styles.stitch, variant === 'outline' ? styles.stitchOutline : { borderColor: fg }]} />
      {busy ? <ActivityIndicator size="small" color={fg} /> : icon ? <Ionicons name={icon} size={size === 'compact' ? 15 : 18} color={fg} /> : null}
      <Text style={[styles.label, size === 'compact' && styles.labelCompact, { color: fg }]} numberOfLines={1}>
        {label.toUpperCase()}
      </Text>
    </Pressable>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    base: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderRadius: shapes.sm,
      overflow: 'hidden',
    },
    regular: { minHeight: 54, paddingHorizontal: 20 },
    compact: { minHeight: 44, paddingHorizontal: 14, gap: 6 },
    ink: { backgroundColor: c.primary },
    thread: { backgroundColor: c.accent },
    outline: { borderWidth: 1, borderColor: c.onSurface, backgroundColor: 'transparent' },
    stitch: {
      position: 'absolute',
      top: 4,
      left: 4,
      right: 4,
      bottom: 4,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderRadius: 2,
      opacity: 0.45,
    },
    stitchOutline: { borderColor: c.outline, opacity: 0 },
    label: { fontFamily: fonts.monoMedium, fontSize: 12.5, letterSpacing: 1.4, flexShrink: 1 },
    labelCompact: { fontSize: 11, letterSpacing: 1.2 },
    pressed: { opacity: 0.72, transform: [{ scale: 0.98 }] },
  });
