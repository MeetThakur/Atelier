import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { Item } from '../types';
import { categoryAppearance, useWardrobeCategories } from '../lib/categories';
import { brutal, fonts, shapes, useTheme, type Palette } from '../theme';
import { BrutalButton } from './Brutal';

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
            <Pressable accessibilityLabel="Close categories" accessibilityRole="button" onPress={onClose} hitSlop={8} style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
              <Ionicons name="close" size={20} color={c.onSurface} />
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
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
                  {otherCategories.map((category) => (
                    <Pressable
                      key={category}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: destination === category }}
                      onPress={() => {
                        void Haptics.selectionAsync();
                        setDestination(category);
                      }}
                      style={[styles.row, destination === category && styles.rowSelected]}
                    >
                      <Text style={[styles.rowLabel, destination === category && styles.rowLabelSelected]}>{category}</Text>
                      <Ionicons
                        name={destination === category ? 'checkmark-circle' : 'ellipse-outline'}
                        size={22}
                        color={destination === category ? '#111111' : c.onSurfaceVariant}
                      />
                    </Pressable>
                  ))}
                </ScrollView>
              )}
              <View style={styles.footer}>
                <BrutalButton label="Cancel" tone="paper" size="compact" onPress={() => setRemoving(null)} style={styles.flex} />
                <BrutalButton
                  label={affectedCount > 0 ? 'Move and remove' : 'Remove'}
                  tone="pink"
                  size="compact"
                  disabled={!target}
                  onPress={remove}
                  style={styles.flex}
                />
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
                <BrutalButton
                  label="Add"
                  icon="add"
                  size="compact"
                  accessibilityLabel="Add category"
                  disabled={!canAdd}
                  onPress={add}
                />
              </View>
              {nameError && <Text accessibilityLiveRegion="polite" style={styles.error}>{nameError}</Text>}
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
                {categories.map((category) => {
                  const count = counts.get(category) ?? 0;
                  const appearance = categoryAppearance(category, c);
                  return (
                    <View key={category} style={styles.row}>
                      <View style={[styles.rowIcon, { backgroundColor: appearance.bg }]}>
                        <Ionicons name={appearance.icon} size={18} color="#111111" />
                      </View>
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
                          hitSlop={4}
                          style={({ pressed }) => [styles.trashButton, pressed && styles.pressed]}
                        >
                          <Ionicons name="trash-outline" size={17} color="#111111" />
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
  sheet: {
    maxHeight: '85%',
    paddingHorizontal: 20,
    paddingTop: 18,
    borderTopLeftRadius: shapes.xxl,
    borderTopRightRadius: shapes.xxl,
    borderWidth: brutal.border,
    borderBottomWidth: 0,
    borderColor: c.ink,
    backgroundColor: c.surface,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  title: { fontFamily: fonts.extraBold, fontSize: 30, letterSpacing: -1.2, color: c.onSurface, flexShrink: 1 },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: brutal.border,
    borderColor: c.ink,
    backgroundColor: c.cardBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { fontFamily: fonts.extraBold, fontSize: 20, letterSpacing: -0.5, color: c.onSurface, paddingBottom: 6 },
  description: { fontFamily: fonts.medium, fontSize: 13.5, lineHeight: 19, color: c.onSurfaceVariant, marginBottom: 12 },
  addRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 12 },
  input: {
    flex: 1,
    height: 44,
    paddingHorizontal: 14,
    borderWidth: brutal.border,
    borderColor: c.ink,
    borderRadius: shapes.lg,
    backgroundColor: c.cardBg,
    color: c.onSurface,
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  error: { fontFamily: fonts.bold, fontSize: 12.5, color: c.error, marginBottom: 10 },
  list: { gap: 8, paddingBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: shapes.lg,
    borderWidth: brutal.border,
    borderColor: c.ink,
    backgroundColor: c.cardBg,
  },
  rowSelected: { backgroundColor: c.lime, borderColor: '#111111' },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: shapes.md,
    borderWidth: brutal.border,
    borderColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCopy: { flex: 1, gap: 1 },
  rowLabel: { fontFamily: fonts.bold, fontSize: 15, color: c.onSurface, flexShrink: 1 },
  rowLabelSelected: { color: '#111111' },
  meta: { fontFamily: fonts.medium, fontSize: 12, color: c.onSurfaceVariant },
  trashButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: brutal.border,
    borderColor: '#111111',
    backgroundColor: c.pink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { flexDirection: 'row', gap: 10, marginTop: 12 },
  flex: { flex: 1 },
  pressed: { opacity: 0.75 },
});
