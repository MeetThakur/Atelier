import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme, useThemeMode, brutal, fonts, shapes, type Palette } from '../../theme';
import type { CanvasBackdrop } from './canvasTypes';
import { BACKDROPS } from './canvasUtils';

type Props = {
  visible: boolean;
  selectedBackdrop: CanvasBackdrop;
  matchColor: string;
  onSelect: (backdrop: CanvasBackdrop) => void;
  onClose: () => void;
};

export function BackdropSelector({ visible, selectedBackdrop, matchColor, onSelect, onClose }: Props) {
  const c = useTheme();
  const { isDark } = useThemeMode();
  const styles = makeStyles(c);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.scrim}>
        <Pressable accessibilityLabel="Dismiss backdrop selector" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>Backdrop</Text>
            <Pressable
              accessibilityLabel="Close backdrop selector"
              accessibilityRole="button"
              onPress={onClose}
              hitSlop={8}
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={20} color={c.onSurface} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
            {BACKDROPS.map((b) => {
              const selected = b.id === selectedBackdrop;
              const preview = b.id === 'match' ? matchColor : isDark ? b.bgDark : b.bgLight;
              return (
                <Pressable
                  key={b.id}
                  accessibilityLabel={b.label}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    onSelect(b.id);
                    onClose();
                  }}
                  style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}
                >
                  <View style={[styles.swatch, { backgroundColor: preview }]}>
                    {b.id === 'grid' && <Ionicons name="grid-outline" size={18} color={c.onSurfaceVariant} />}
                    {b.id === 'match' && <Ionicons name="color-wand" size={18} color={isDark ? '#F4F4EE' : '#111111'} />}
                  </View>
                  <View style={styles.optionText}>
                    <Text style={[styles.optionName, selected && styles.optionNameSelected]}>{b.label}</Text>
                    {b.id === 'match' && (
                      <Text style={[styles.optionHint, selected && styles.optionNameSelected]}>Tints the board from your pieces</Text>
                    )}
                  </View>
                  {selected && <Ionicons name="checkmark-circle" size={22} color="#111111" />}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function makeStyles(c: Palette) {
  return StyleSheet.create({
    scrim: { flex: 1, backgroundColor: c.scrim, justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: shapes.xxl,
      borderTopRightRadius: shapes.xxl,
      borderWidth: brutal.border,
      borderBottomWidth: 0,
      borderColor: c.ink,
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 36,
      maxHeight: '78%',
    },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    title: { fontFamily: fonts.extraBold, fontSize: 30, letterSpacing: -1.2, color: c.onSurface },
    close: {
      width: 38,
      height: 38,
      borderRadius: 19,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.cardBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    list: { gap: 10, paddingBottom: 12 },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: 10,
      borderRadius: shapes.lg,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.cardBg,
    },
    optionSelected: { backgroundColor: c.lime, borderColor: '#111111' },
    swatch: {
      width: 44,
      height: 44,
      borderRadius: shapes.md,
      borderWidth: brutal.border,
      borderColor: c.ink,
      alignItems: 'center',
      justifyContent: 'center',
    },
    optionText: { flex: 1, gap: 1 },
    optionName: { fontFamily: fonts.bold, fontSize: 15, color: c.onSurface },
    optionHint: { fontFamily: fonts.medium, fontSize: 12, color: c.onSurfaceVariant },
    optionNameSelected: { color: '#111111' },
    pressed: { opacity: 0.8 },
  });
}
