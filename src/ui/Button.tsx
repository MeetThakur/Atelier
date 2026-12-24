import { ActivityIndicator, type StyleProp, StyleSheet, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';
import { Type } from './Type';

type Tone = 'solid' | 'soft' | 'veil' | 'danger';

type ButtonProps = {
  label: string;
  onPress: () => void;
  icon?: IconName;
  tone?: Tone;
  busy?: boolean;
  disabled?: boolean;
  ink?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

function useTone(tone: Tone, ink?: string) {
  const c = useTheme();
  if (tone === 'solid') return { bg: ink ?? c.ink, fg: c.onInk };
  if (tone === 'danger') return { bg: c.surface, fg: c.danger };
  if (tone === 'veil') return { bg: 'transparent', fg: ink ?? c.ink };
  return { bg: c.surface, fg: c.ink };
}

export function Button({ label, onPress, icon, tone = 'solid', busy = false, disabled, ink, style, accessibilityLabel }: ButtonProps) {
  const { bg, fg } = useTone(tone, ink);
  return (
    <Press
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={[styles.button, { backgroundColor: bg }, tone === 'veil' && { borderWidth: 1.5, borderColor: fg }, style]}
    >
      {busy ? <ActivityIndicator size="small" color={fg} /> : icon ? <Icon name={icon} size={19} color={fg} weight={2} /> : null}
      <Type variant="label" color={fg} numberOfLines={1}>{label}</Type>
    </Press>
  );
}

type IconButtonProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  background?: string;
  filled?: boolean;
  selected?: boolean;
  disabled?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ icon, label, onPress, color, background = 'transparent', filled, selected, disabled, size = 48, style }: IconButtonProps) {
  const c = useTheme();
  return (
    <Press
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      disabled={disabled}
      onPress={onPress}
      depth={0.88}
      hitSlop={size < 48 ? (48 - size) / 2 : 0}
      style={[styles.icon, { width: size, height: size, backgroundColor: background }, style]}
    >
      <Icon name={icon} color={color ?? c.ink} filled={filled} />
    </Press>
  );
}

type ChipProps = { label: string; selected: boolean; onPress: () => void; ink?: string; role?: 'radio' | 'checkbox' | 'button' };

export function Chip({ label, selected, onPress, ink, role = 'radio' }: ChipProps) {
  const c = useTheme();
  const main = ink ?? c.ink;
  return (
    <Press
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ selected, checked: selected }}
      onPress={onPress}
      style={[styles.chip, selected ? { backgroundColor: main } : { backgroundColor: ink ? 'transparent' : c.surface, borderWidth: ink ? 1.5 : 0, borderColor: main }]}
    >
      <Type variant="label" color={selected ? c.onInk : main} numberOfLines={1}>{label}</Type>
    </Press>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 54, borderRadius: 27, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  icon: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 44, borderRadius: 22, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
});
