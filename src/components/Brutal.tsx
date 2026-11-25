import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, brutal, fonts, shapes, type Palette } from '../theme';

type BoxProps = {
  children: ReactNode;
  radius?: number;
  offset?: number;
  background?: string;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
};

export function BrutalBox({ children, radius = shapes.xl, offset = brutal.shadow, background, style, contentStyle }: BoxProps) {
  const c = useTheme();
  return (
    <View style={[{ paddingRight: offset, paddingBottom: offset }, style]}>
      <View style={[StyleSheet.absoluteFill, { top: offset, left: offset, borderRadius: radius, backgroundColor: c.shadow }]} />
      <View
        style={[
          {
            borderRadius: radius,
            borderWidth: brutal.border,
            borderColor: c.ink,
            backgroundColor: background ?? c.cardBg,
            overflow: 'hidden',
          },
          contentStyle,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

type DialogProps = {
  title: string;
  message?: string;
  onClose?: () => void;
  children?: ReactNode;
};

export function DialogCard({ title, message, onClose, children }: DialogProps) {
  const c = useTheme();
  return (
    <BrutalBox radius={shapes.xxl} offset={brutal.shadow + 2} style={styles.dialog} contentStyle={styles.dialogBody}>
      <View style={styles.dialogHeader}>
        <Text accessibilityRole="header" style={[styles.dialogTitle, { color: c.onSurface }]}>{title}</Text>
        {onClose && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={onClose}
            hitSlop={8}
            style={({ pressed }) => [styles.dialogClose, { borderColor: c.ink, backgroundColor: c.surface }, pressed && styles.pressed]}
          >
            <Ionicons name="close" size={18} color={c.onSurface} />
          </Pressable>
        )}
      </View>
      {message ? <Text style={[styles.dialogMessage, { color: c.onSurfaceVariant }]}>{message}</Text> : null}
      {children}
    </BrutalBox>
  );
}

type Tone = 'lime' | 'pink' | 'paper' | 'ink';

type ButtonProps = {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  tone?: Tone;
  size?: 'compact' | 'regular';
  busy?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  stretch?: boolean;
};

const toneColors = (c: Palette, tone: Tone) => {
  switch (tone) {
    case 'lime': return { bg: c.lime, fg: c.onLime };
    case 'pink': return { bg: c.pink, fg: c.onPink };
    case 'ink': return { bg: c.ink, fg: c.surface };
    default: return { bg: c.cardBg, fg: c.onSurface };
  }
};

export function BrutalButton({
  label,
  onPress,
  icon,
  tone = 'lime',
  size = 'regular',
  busy,
  disabled,
  accessibilityLabel,
  accessibilityHint,
  style,
  stretch,
}: ButtonProps) {
  const c = useTheme();
  const { bg, fg } = toneColors(c, tone);
  const offset = size === 'compact' ? 3 : brutal.shadow;
  const height = size === 'compact' ? 44 : 54;
  const inactive = disabled || busy;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      style={[{ paddingRight: offset, paddingBottom: offset, opacity: disabled ? 0.5 : 1 }, stretch && { alignSelf: 'stretch' }, style]}
    >
      {({ pressed }) => (
        <>
          <View style={[StyleSheet.absoluteFill, { top: offset, left: offset, borderRadius: shapes.lg, backgroundColor: c.shadow }]} />
          <View
            style={[
              styles.face,
              {
                height,
                paddingHorizontal: size === 'compact' ? 14 : 20,
                backgroundColor: bg,
                borderColor: c.ink,
                transform: pressed ? [{ translateX: offset }, { translateY: offset }] : [],
              },
            ]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={fg} />
            ) : icon ? (
              <Ionicons name={icon} size={size === 'compact' ? 17 : 20} color={fg} />
            ) : null}
            <Text style={[styles.label, size === 'compact' && styles.labelCompact, { color: fg }]} numberOfLines={1}>
              {label}
            </Text>
          </View>
        </>
      )}
    </Pressable>
  );
}

type StickerProps = {
  label: string;
  tone?: 'pink' | 'lime' | 'paper';
  rotate?: number;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
};

export function Sticker({ label, tone = 'pink', rotate = 6, style, small }: StickerProps) {
  const c = useTheme();
  const bg = tone === 'pink' ? c.pink : tone === 'lime' ? c.lime : c.cardBg;
  const fg = tone === 'paper' ? c.onSurface : '#111111';
  return (
    <View
      pointerEvents="none"
      style={[
        styles.sticker,
        small && styles.stickerSmall,
        { backgroundColor: bg, borderColor: c.ink, transform: [{ rotate: `${rotate}deg` }] },
        style,
      ]}
    >
      <Text style={[styles.stickerLabel, small && styles.stickerLabelSmall, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

type IconButtonProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  bordered?: boolean;
  active?: boolean;
};

export function IconSquare({ icon, label, onPress, bordered = true, active }: IconButtonProps) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconSquare,
        bordered && { borderWidth: brutal.border, borderColor: c.ink, backgroundColor: active ? c.lime : c.cardBg },
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name={icon} size={19} color={active ? '#111111' : c.onSurface} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dialog: { width: '100%', maxWidth: 380 },
  dialogBody: { padding: 22, gap: 10 },
  dialogHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  dialogTitle: { flexShrink: 1, fontFamily: fonts.extraBold, fontSize: 24, letterSpacing: -0.8 },
  dialogClose: { width: 34, height: 34, borderRadius: 17, borderWidth: brutal.border, alignItems: 'center', justifyContent: 'center' },
  dialogMessage: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21 },
  face: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: shapes.lg,
    borderWidth: brutal.border,
  },
  label: { fontFamily: fonts.extraBold, fontSize: 15.5, letterSpacing: -0.2, flexShrink: 1 },
  labelCompact: { fontSize: 14 },
  sticker: {
    alignSelf: 'flex-start',
    borderWidth: brutal.border,
    borderRadius: shapes.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  stickerSmall: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: shapes.sm },
  stickerLabel: { fontFamily: fonts.extraBold, fontSize: 14, letterSpacing: -0.2 },
  stickerLabelSmall: { fontSize: 11.5, letterSpacing: 0.2 },
  iconSquare: { width: 44, height: 44, borderRadius: shapes.lg, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6, transform: [{ scale: 0.95 }] },
});
