import React from 'react';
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
import type { Item, SavedOutfit } from '../../types';
import { resolvePieceImage } from './canvasUtils';

type Props = {
  visible: boolean;
  savedOutfits: SavedOutfit[];
  items: Item[];
  onClose: () => void;
  onLoadOutfit: (outfit: SavedOutfit) => void;
  onDeleteOutfit: (id: string) => void;
};

export function SavedLooksModal({
  visible,
  savedOutfits,
  items,
  onClose,
  onLoadOutfit,
  onDeleteOutfit,
}: Props) {
  const c = useTheme();
  const styles = makeStyles(c);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.modalBackdrop}>
        <Pressable
          accessibilityLabel="Dismiss saved outfits"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={styles.savedModalCard}>
          <View style={styles.savedModalHeader}>
            <Text accessibilityRole="header" style={styles.savedModalTitle}>Saved looks</Text>
            <Pressable
              accessibilityLabel="Close saved outfits modal"
              accessibilityRole="button"
              onPress={onClose}
              hitSlop={8}
              style={({ pressed }) => [styles.closeSavedBtn, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={20} color={c.onSurface} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.savedOutfitsList}
          >
            {savedOutfits.length === 0 ? (
              <View style={styles.emptySavedWrap}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="bookmark" size={26} color="#111111" />
                </View>
                <Text style={styles.emptySavedTitle}>No saved looks yet</Text>
                <Text style={styles.emptySavedText}>
                  Style an outfit on the canvas and tap Save to add it to your lookbook.
                </Text>
              </View>
            ) : (
              savedOutfits.map((outfit) => {
                const images = outfit.pieces.flatMap((piece) => {
                  const image = resolvePieceImage(piece, items);
                  return image ? [image] : [];
                });
                return (
                  <View key={outfit.id} style={styles.savedOutfitCard}>
                    <View style={styles.savedOutfitInfo}>
                      <Text style={styles.savedOutfitName}>{outfit.name}</Text>
                      <Text style={styles.savedOutfitDate}>
                        {outfit.createdAt} · {images.length} {images.length === 1 ? 'piece' : 'pieces'}
                      </Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.savedThumbsRow}
                      >
                        {images.map((image, i) => (
                          <Image
                            key={i}
                            source={{ uri: image }}
                            style={styles.savedMiniThumb}
                            resizeMode="contain"
                          />
                        ))}
                      </ScrollView>
                    </View>

                    <View style={styles.savedOutfitActions}>
                      <Pressable
                        accessibilityLabel={`Load look: ${outfit.name}`}
                        accessibilityRole="button"
                        disabled={images.length === 0}
                        onPress={() => {
                          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          onLoadOutfit(outfit);
                        }}
                        style={({ pressed }) => [
                          styles.loadOutfitBtn,
                          images.length === 0 && styles.btnDisabled,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text style={styles.loadOutfitBtnText}>Load</Text>
                      </Pressable>
                      <Pressable
                        accessibilityLabel={`Delete saved look: ${outfit.name}`}
                        accessibilityRole="button"
                        onPress={() => {
                          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                          onDeleteOutfit(outfit.id);
                        }}
                        style={({ pressed }) => [styles.deleteOutfitBtn, pressed && styles.pressed]}
                      >
                        <Ionicons name="trash-outline" size={16} color="#111111" />
                      </Pressable>
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function makeStyles(c: Palette) {
  return StyleSheet.create({
    modalBackdrop: { flex: 1, backgroundColor: c.scrim, justifyContent: 'flex-end' },
    savedModalCard: {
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
    savedModalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    savedModalTitle: { fontFamily: fonts.extraBold, fontSize: 30, letterSpacing: -1.2, color: c.onSurface },
    closeSavedBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.cardBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    savedOutfitsList: { gap: 12, paddingBottom: 16 },
    emptySavedWrap: { alignItems: 'center', paddingVertical: 36, gap: 8 },
    emptyIcon: {
      width: 58,
      height: 58,
      borderRadius: 29,
      borderWidth: brutal.border,
      borderColor: '#111111',
      backgroundColor: c.lime,
      alignItems: 'center',
      justifyContent: 'center',
      transform: [{ rotate: '-8deg' }],
    },
    emptySavedTitle: { fontFamily: fonts.extraBold, fontSize: 19, letterSpacing: -0.5, color: c.onSurface, marginTop: 6 },
    emptySavedText: { fontFamily: fonts.medium, fontSize: 13.5, lineHeight: 19, color: c.onSurfaceVariant, textAlign: 'center', paddingHorizontal: 24 },
    savedOutfitCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 14,
      borderRadius: shapes.lg,
      backgroundColor: c.cardBg,
      borderWidth: brutal.border,
      borderColor: c.ink,
    },
    savedOutfitInfo: { flex: 1, marginRight: 12 },
    savedOutfitName: { fontFamily: fonts.extraBold, fontSize: 16, letterSpacing: -0.3, color: c.onSurface },
    savedOutfitDate: { fontFamily: fonts.medium, fontSize: 12, color: c.onSurfaceVariant, marginTop: 2 },
    savedThumbsRow: { flexDirection: 'row', marginTop: 10 },
    savedMiniThumb: {
      width: 42,
      height: 42,
      borderRadius: shapes.sm,
      borderWidth: brutal.border,
      borderColor: c.ink,
      marginRight: 6,
      backgroundColor: c.imageBg,
    },
    savedOutfitActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    loadOutfitBtn: {
      paddingHorizontal: 14,
      height: 38,
      justifyContent: 'center',
      borderRadius: shapes.full,
      borderWidth: brutal.border,
      borderColor: '#111111',
      backgroundColor: c.lime,
    },
    loadOutfitBtnText: { fontFamily: fonts.extraBold, fontSize: 13, color: '#111111' },
    deleteOutfitBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      borderWidth: brutal.border,
      borderColor: '#111111',
      backgroundColor: c.pink,
      alignItems: 'center',
      justifyContent: 'center',
    },
    btnDisabled: { opacity: 0.4 },
    pressed: { opacity: 0.75 },
  });
}
