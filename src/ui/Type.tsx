import { Text, type TextProps, type TextStyle } from 'react-native';
import { fonts, useTheme } from '../theme';

const variants = {
  hero: { fontFamily: fonts.display, fontSize: 64, lineHeight: 62, letterSpacing: -1.6 },
  display: { fontFamily: fonts.display, fontSize: 46, lineHeight: 47, letterSpacing: -1 },
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 35, letterSpacing: -0.5 },
  heading: { fontFamily: fonts.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  label: { fontFamily: fonts.semiBold, fontSize: 15, lineHeight: 20 },
  small: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

export type Variant = keyof typeof variants;

const LIMIT: Record<Variant, number> = { hero: 1.1, display: 1.15, title: 1.2, heading: 1.25, body: 1.5, label: 1.35, small: 1.4 };

type Props = TextProps & { variant?: Variant; color?: string; center?: boolean };

export function Type({ variant = 'body', color, center, style, ...props }: Props) {
  const c = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={LIMIT[variant]}
      accessibilityRole={variant === 'hero' || variant === 'display' || variant === 'title' ? 'header' : undefined}
      {...props}
      style={[variants[variant], { color: color ?? c.ink }, center && { textAlign: 'center' }, style]}
    />
  );
}
