import { createContext, useCallback, useContext, useEffect, type ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { space, useTheme } from '../theme';
import { IconButton } from './Button';
import { Type } from './Type';
import { useMarkSheetOpen } from './sheetStore';
import { useBack } from './useBack';

const EASE = Easing.bezier(0.22, 1, 0.36, 1);
const SheetClose = createContext<(after?: () => void) => void>(() => {});
export const useSheetClose = () => useContext(SheetClose);

type Props = { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode };

export function Sheet({ title, onClose, children, footer }: Props) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const offset = useSharedValue(1);
  const drag = useSharedValue(0);
  const closing = useSharedValue(false);

  useEffect(() => {
    offset.set(withTiming(0, { duration: reduced ? 0 : 380, easing: EASE }));
  }, [offset, reduced]);

  const close = useCallback((after?: () => void) => {
    if (closing.get()) return;
    closing.set(true);
    const finish = () => {
      onClose();
      after?.();
    };
    offset.set(withTiming(1, { duration: reduced ? 0 : 220, easing: Easing.in(Easing.quad) }, (finished) => {
      if (finished) scheduleOnRN(finish);
    }));
  }, [closing, offset, onClose, reduced]);

  useBack(() => close());
  useMarkSheetOpen();

  const pan = Gesture.Pan()
    .onUpdate(({ translationY }) => drag.set(Math.max(0, translationY)))
    .onEnd(({ translationY, velocityY }) => {
      if (translationY > 110 || velocityY > 900) scheduleOnRN(close);
      else drag.set(withTiming(0, { duration: 220, easing: EASE }));
    });

  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() * height + drag.get() }] }));
  const scrim = useAnimatedStyle(() => ({ opacity: interpolate(offset.get(), [0, 1], [1, 0]) }));

  return (
    <SheetClose.Provider value={close}>
      <View style={[StyleSheet.absoluteFill, styles.root]} accessibilityViewIsModal>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, scrim]}>
          <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={() => close()} />
        </Animated.View>
        <KeyboardAvoidingView behavior="padding" pointerEvents="box-none" style={styles.avoid}>
          <Animated.View style={[styles.panel, { backgroundColor: c.bg, maxHeight: height * 0.88, paddingBottom: Math.max(insets.bottom, 16) + 8 }, panel]}>
            <GestureDetector gesture={pan}>
              <View style={styles.header}>
                <Type variant="title" style={styles.title}>{title}</Type>
                <IconButton icon="close" label={`Close ${title.toLowerCase()}`} background={c.surface} size={40} onPress={() => close()} />
              </View>
            </GestureDetector>
            <Animated.ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.content} style={styles.scroll}>
              {children}
            </Animated.ScrollView>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </SheetClose.Provider>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 50 },
  avoid: { flex: 1, justifyContent: 'flex-end' },
  panel: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderCurve: 'continuous', overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.gutter, paddingTop: 22, paddingBottom: 14 },
  title: { flex: 1 },
  scroll: { flexGrow: 0 },
  content: { paddingHorizontal: space.gutter, paddingBottom: 12 },
  footer: { paddingHorizontal: space.gutter, paddingTop: 12 },
});
