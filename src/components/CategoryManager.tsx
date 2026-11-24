import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { Item } from '../types';
import { categoryAppearance, useWardrobeCategories } from '../lib/categories';
import { fonts, shapes, useTheme, type Palette } from '../theme';

type Props = {
  visible: boolean;
  items: readonly Item[];
  onClose: () => void;
  onAdd: (name: string) => void;
  onRemove: (name: string, destination: string) => void;
};

export function CategoryManager({ visible, ...props }: Props) {
  return visible ? <CategorySheet {...props} /> : null;
}

function CategorySheet({ items, onClose, onAdd, onRemove }: Omit<Props, 'visible'>) {
  const categories = useWardrobeCategories();
  const c = useTheme();
  const styles = makeStyles(c);
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [removing, setRemoving] = useState<string | null>(null);
  const [destination, setDestination] = useState<string | null>(null);

  const counts = useMemo(() => {
    const result = new Map<string, number>();
    for (const item of items) result.set(item.category, (result.get(item.category) ?? 0) + 1);
    return result;
  }, [items]);

  const newName = name.trim();
  const key = newName.toLowerCase();
  const nameError = key === 'all' ? '“All” is reserved for viewing every piece.'
    : categories.some((category) => category.toLowerCase() === key) ? 'This category already exists.'
    : null;
  const canAdd = Boolean(newName && !nameError);
  const otherCategories = categories.filter((category) => category !== removing);
  const affectedCount = removing ? counts.get(removing) ?? 0 : 0;
  const target = affectedCount === 0 ? otherCategories[0] : destination;

  const add = () => {
    if (!canAdd) return;
    onAdd(newName);
    setName('');
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const remove = () => {
    if (!removing || !target || !otherCategories.includes(target)) return;
    onRemove(removing, target);
    setRemoving(null);
    setDestination(null);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>Categories</Text>
            <Pressable accessibilityLabel="Close categories" accessibilityRole="button" onPress={onClose} style={styles.iconButton}>
              <Ionicons name="close" size={22} color={c.onSurface} />
            </Pressable>
          </View>

          {removing ? (
            <>
              <Text style={styles.heading}>Remove {removing}?</Text>
              {affectedCount > 0 && (
                <Text style={styles.description}>
                  Move {affectedCount} {affectedCount === 1 ? 'piece' : 'pieces'} to another category.
                </Text>
              )}
              {affectedCount > 0 && (
                <ScrollView showsVerticalScrollIndicator={false}>
                  {otherCategories.map((category) => (
                    <Pressable
                      key={category}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: destination === category }}
                      onPress={() => {
                        void Haptics.selectionAsync();
                        setDestination(category);
                      }}
                      style={styles.row}
                    >
                      <Text style={styles.rowLabel}>{category}</Text>
                      <Ionicons
                        name={destination === category ? 'radio-button-on' : 'radio-button-off'}
                        size={19}
                        color={destination === category ? c.accent : c.onSurfaceVariant}
                      />
                    </Pressable>
                  ))}
                </ScrollView>
              )}
              <View style={styles.footer}>
                <Pressable accessibilityRole="button" onPress={() => setRemoving(null)} style={styles.textButton}>
                  <Text style={styles.cancelLabel}>Cancel</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !target }}
                  disabled={!target}
                  onPress={remove}
                  style={[styles.primaryButton, styles.removeButton, !target && styles.disabled]}
                >
                  <Text style={styles.removeLabel}>{affectedCount > 0 ? 'Move and remove' : 'Remove category'}</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <View style={styles.addRow}>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  onSubmitEditing={add}
                  placeholder="New category name"
                  placeholderTextColor={c.onSurfaceVariant}
                  accessibilityLabel="New category name"
                  autoCapitalize="words"
                  returnKeyType="done"
                  maxLength={32}
                  style={styles.input}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Add category"
                  accessibilityState={{ disabled: !canAdd }}
                  disabled={!canAdd}
                  onPress={add}
                  style={[styles.primaryButton, !canAdd && styles.disabled]}
                >
                  <Text style={styles.primaryLabel}>Add</Text>
                </Pressable>
              </View>
              {nameError && <Text accessibilityLiveRegion="polite" style={styles.error}>{nameError}</Text>}
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                {categories.map((category) => {
                  const count = counts.get(category) ?? 0;
                  const appearance = categoryAppearance(category, c);
                  return (
                    <View key={category} style={styles.row}>
                      <Ionicons name={appearance.icon} size={19} color={appearance.color} />
                      <View style={styles.rowCopy}>
                        <Text style={styles.rowLabel}>{category}</Text>
                        <Text style={styles.meta}>{count} {count === 1 ? 'piece' : 'pieces'}</Text>
                      </View>
                      {categories.length > 1 && (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Remove ${category} category`}
                          onPress={() => {
                            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                            setDestination(null);
                            setRemoving(category);
                          }}
                          style={styles.iconButton}
                        >
                          <Ionicons name="trash-outline" size={19} color={c.error} />
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </ScrollView>
              {categories.length === 1 && <Text style={styles.description}>Keep at least one category.</Text>}
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: c.scrim },
  sheet: { maxHeight: '85%', paddingHorizontal: 20, paddingTop: 14, borderTopLeftRadius: shapes.xxl, borderTopRightRadius: shapes.xxl, backgroundColor: c.surface },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  title: { fontFamily: fonts.editorial, fontSize: 38, color: c.onSurface, flexShrink: 1 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  heading: { fontFamily: fonts.semiBold, fontSize: 17, color: c.onSurface, paddingBottom: 8 },
  description: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: c.onSurfaceVariant, marginBottom: 12 },
  addRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  input: { flex: 1, minHeight: 46, paddingHorizontal: 12, borderWidth: 1, borderColor: c.outline, borderRadius: shapes.md, color: c.onSurface, fontFamily: fonts.medium },
  primaryButton: { justifyContent: 'center', alignItems: 'center', minHeight: 46, paddingHorizontal: 16, borderRadius: shapes.sm, backgroundColor: c.primary },
  primaryLabel: { fontFamily: fonts.monoMedium, letterSpacing: 1.3, textTransform: 'uppercase', fontSize: 12, color: c.onPrimary },
  removeButton: { backgroundColor: c.errorContainer, flexShrink: 1 },
  removeLabel: { fontFamily: fonts.semiBold, fontSize: 14, color: c.onErrorContainer, textAlign: 'center' },
  disabled: { opacity: 0.45 },
  error: { fontFamily: fonts.medium, fontSize: 12, color: c.error, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 56, paddingVertical: 5, borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.outline },
  rowCopy: { flex: 1, gap: 2 },
  rowLabel: { fontFamily: fonts.medium, fontSize: 14, color: c.onSurface, flexShrink: 1 },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: c.onSurfaceVariant },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 12, marginTop: 12 },
  textButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  cancelLabel: { fontFamily: fonts.semiBold, fontSize: 14, color: c.onSurfaceVariant },
});
