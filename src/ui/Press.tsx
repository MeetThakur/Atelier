import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const SPRING = { damping: 22, stiffness: 420, mass: 0.6 };

type Props = Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children?: ReactNode; depth?: number };

export function Press({ style, children, depth = 0.96, disabled, onPressIn, onPressOut, ...props }: Props) {
  const pressed = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: 1 - pressed.get() * (1 - depth) }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...props}
      disabled={disabled}
      accessibilityState={{ disabled: Boolean(disabled), ...props.accessibilityState }}
      onPressIn={(event) => {
        pressed.set(withSpring(1, SPRING));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        pressed.set(withSpring(0, SPRING));
        onPressOut?.(event);
      }}
      style={[style, animated, disabled ? { opacity: 0.38 } : null]}
    >
      {children}
    </AnimatedPressable>
  );
}
