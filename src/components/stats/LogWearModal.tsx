import React, { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme, brutal, fonts, shapes, type Palette } from '../../theme';
import { categoryAppearance } from '../../lib/categories';
import { BrutalButton } from '../Brutal';
import { itemDisplayName } from '../../lib/format';
import { CategoryChips } from '../CategoryChips';
import type { Category, Item } from '../../types';

type Props = {
  visible: boolean;
  selectedDateKey: string;
  items: Item[];
  initialPieceIds: string[];
  onClose: () => void;
  onSave: (pieceIds: string[]) => void;
};

function formatPrettyDate(dateKey: string): string {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function LogWearModal({
  visible,
  selectedDateKey,
  items,
  initialPieceIds = [],
  onClose,
  onSave,
}: Props) {
  const c = useTheme();
  const styles = makeStyles(c);

  const [selectedPieceIds, setSelectedPieceIds] = useState<string[]>(initialPieceIds || []);
  const [modalCategory, setModalCategory] = useState<Category>('All');

  const handleTogglePiece = (pieceId: string) => {
    void Haptics.selectionAsync();
    setSelectedPieceIds((prev) =>
      prev.includes(pieceId) ? prev.filter((id) => id !== pieceId) : [...prev, pieceId]
    );
  };

  const handleClearSelection = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPieceIds([]);
  };

  const handleSave = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSave(selectedPieceIds);
    onClose();
  };

  const filteredItems = items.filter(
    (item) => modalCategory === 'All' || item.category === modalCategory
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <Pressable
          accessibilityLabel="Dismiss outfit logger"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View>
              <Text accessibilityRole="header" style={styles.modalTitle}>Log outfit</Text>
              <Text style={styles.modalSubtitle}>{formatPrettyDate(selectedDateKey)}</Text>
            </View>
            <Pressable
              accessibilityLabel="Close modal"
              accessibilityRole="button"
              onPress={onClose}
              hitSlop={8}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={20} color={c.onSurface} />
            </Pressable>
          </View>

          <View style={styles.categories}>
            <CategoryChips dense value={modalCategory} onChange={setModalCategory} />
          </View>

          {/* Pieces Grid */}
          <ScrollView
            style={styles.piecesList}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.piecesGrid}
          >
            {filteredItems.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyText}>No pieces in this category</Text>
              </View>
            ) : (
              filteredItems.map((item) => {
                const isSelected = selectedPieceIds.includes(item.id);
                return (
                  <Pressable
                    key={item.id}
                    accessibilityLabel={`${itemDisplayName(item)}${isSelected ? ', selected' : ''}`}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => handleTogglePiece(item.id)}
                    style={({ pressed }) => [
                      styles.pieceTile,
                      isSelected && styles.pieceTileSelected,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={[styles.pieceImgFrame, { backgroundColor: categoryAppearance(item.category, c).bg }]}>
                      <Image
                        source={{ uri: item.image }}
                        style={styles.pieceImg}
                        resizeMode="contain"
                      />
                    </View>
                    <Text style={[styles.pieceName, isSelected && styles.pieceNameSelected]} numberOfLines={1}>
                      {itemDisplayName(item)}
                    </Text>
                    {isSelected && (
                      <View style={styles.checkedBadge}>
                        <Ionicons name="checkmark" size={13} color="#111111" />
                      </View>
                    )}
                  </Pressable>
                );
              })
            )}
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.modalFooter}>
            <View style={styles.selectedCountRow}>
              <Text style={styles.selectedCountText}>
                {selectedPieceIds.length} {selectedPieceIds.length === 1 ? 'piece' : 'pieces'} selected
              </Text>
              {selectedPieceIds.length > 0 && (
                <Pressable
                  accessibilityLabel="Deselect all pieces"
                  accessibilityRole="button"
                  onPress={handleClearSelection}
                  hitSlop={8}
                >
                  <Text style={styles.clearSelectionText}>Deselect all</Text>
                </Pressable>
              )}
            </View>
            <View style={styles.footerBtnRow}>
              <BrutalButton label="Cancel" tone="paper" size="compact" accessibilityLabel="Cancel logging" onPress={onClose} />
              <BrutalButton label="Save log" size="compact" accessibilityLabel="Save logged outfit" onPress={handleSave} />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function makeStyles(c: Palette) {
  return StyleSheet.create({
    modalBackdrop: { flex: 1, backgroundColor: c.scrim, justifyContent: 'flex-end' },
    modalCard: {
      backgroundColor: c.surface,
      borderTopLeftRadius: shapes.xxl,
      borderTopRightRadius: shapes.xxl,
      borderWidth: brutal.border,
      borderBottomWidth: 0,
      borderColor: c.ink,
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 36,
      maxHeight: '80%',
    },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 },
    modalTitle: { fontFamily: fonts.extraBold, fontSize: 30, letterSpacing: -1.2, color: c.onSurface },
    modalSubtitle: { fontFamily: fonts.medium, fontSize: 13, color: c.onSurfaceVariant, marginTop: 2 },
    closeBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.cardBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    categories: { marginBottom: 10 },
    piecesList: { maxHeight: 320 },
    piecesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 4, paddingBottom: 14 },
    emptyWrap: { width: '100%', paddingVertical: 32, alignItems: 'center' },
    emptyText: { fontFamily: fonts.medium, fontSize: 13.5, color: c.onSurfaceVariant },
    pieceTile: {
      width: '30.8%',
      borderRadius: shapes.lg,
      backgroundColor: c.cardBg,
      borderWidth: brutal.border,
      borderColor: c.ink,
      alignItems: 'center',
      padding: 6,
      gap: 6,
      position: 'relative',
    },
    pieceTileSelected: { backgroundColor: c.lime, borderColor: '#111111' },
    pieceImgFrame: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: shapes.md,
      borderWidth: brutal.border,
      borderColor: '#111111',
      padding: 6,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pieceImg: { width: '100%', height: '100%' },
    pieceName: { fontFamily: fonts.bold, fontSize: 11.5, color: c.onSurface, textAlign: 'center', paddingHorizontal: 2 },
    pieceNameSelected: { color: '#111111' },
    checkedBadge: {
      position: 'absolute',
      top: 2,
      right: 2,
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: brutal.border,
      borderColor: '#111111',
      backgroundColor: c.lime,
      alignItems: 'center',
      justifyContent: 'center',
    },
    modalFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 10 },
    selectedCountRow: { gap: 2, flexShrink: 1 },
    selectedCountText: { fontFamily: fonts.bold, fontSize: 13, color: c.onSurface },
    clearSelectionText: { fontFamily: fonts.bold, fontSize: 12, color: c.accent, textDecorationLine: 'underline' },
    footerBtnRow: { flexDirection: 'row', gap: 8 },
    pressed: { opacity: 0.8 },
  });
}
