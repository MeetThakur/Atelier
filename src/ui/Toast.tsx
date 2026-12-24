import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Type } from './Type';

type ToastRequest = { id: number; message: string; action?: { label: string; onPress: () => void }; onExpire?: () => void };

let listener: ((toast: ToastRequest | null) => void) | null = null;
let sequence = 0;

export function showToast(message: string, options: Omit<ToastRequest, 'id' | 'message'> = {}): void {
  listener?.({ id: ++sequence, message, ...options });
}

export const dismissToast = () => listener?.(null);

export function ToastHost({ raised = false }: { raised?: boolean }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastRequest | null>(null);
  const current = useRef<ToastRequest | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    listener = (next) => {
      if (timer.current) clearTimeout(timer.current);
      current.current?.onExpire?.();
      current.current = next;
      setToast(next);
      if (!next) return;
      AccessibilityInfo.announceForAccessibility(next.message);
      timer.current = setTimeout(() => {
        next.onExpire?.();
        current.current = null;
        setToast(null);
      }, next.action ? 6000 : 2600);
    };
    return () => {
      listener = null;
      if (timer.current) clearTimeout(timer.current);
      current.current?.onExpire?.();
    };
  }, []);

  if (!toast) return null;

  const act = () => {
    if (timer.current) clearTimeout(timer.current);
    current.current = null;
    setToast(null);
    toast.action?.onPress();
  };

  return (
    <Animated.View
      key={toast.id}
      entering={FadeInDown.duration(260).reduceMotion(ReduceMotion.System)}
      exiting={FadeOutDown.duration(180).reduceMotion(ReduceMotion.System)}
      style={[styles.toast, { bottom: Math.max(insets.bottom, 12) + (raised ? 146 : 84), backgroundColor: c.bar }]}
    >
      <Type variant="label" color={c.barActive === '#FFFFFF' ? '#FFFFFF' : c.ink} style={styles.message} numberOfLines={2}>{toast.message}</Type>
      {toast.action && (
        <Pressable accessibilityRole="button" onPress={act} hitSlop={10} style={({ pressed }) => [styles.action, { backgroundColor: c.barActive, opacity: pressed ? 0.7 : 1 }]}>
          <Type variant="label" color={c.onBarActive}>{toast.action.label}</Type>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', zIndex: 80, alignSelf: 'center', maxWidth: '90%', minHeight: 52, borderRadius: 26, paddingLeft: 22, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 16 },
  message: { flexShrink: 1, paddingVertical: 10, paddingRight: 14 },
  action: { minHeight: 38, borderRadius: 19, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
});
