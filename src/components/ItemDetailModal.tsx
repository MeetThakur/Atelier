import React, { useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { categoryAppearance, useWardrobeCategories } from '../lib/categories';
import type { ClothingCategory, Item, Season } from '../types';
import { SEASON_ICONS, seasons } from '../constants';
import { useTheme, brutal, fonts, shapes, type Palette } from '../theme';
import { BrutalButton } from './Brutal';
import { showAlert } from './AlertHost';

type Props = {
  item: Item | null;
  visible: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onRemove: (item: Item) => void;
  onUpdate?: (id: string, updates: Partial<Omit<Item, 'id' | 'image'>>) => void;
  onLogWorn?: (id: string) => void;
};

export function ItemDetailModal(props: Props) {
  return <ItemDetailSheet key={props.item ? `${props.item.id}-${props.visible}` : 'closed'} {...props} />;
}

function ItemDetailSheet({
  item,
  visible,
  onClose,
  onToggleFavorite,
  onRemove,
  onUpdate,
  onLogWorn,
}: Props) {
  const c = useTheme();
  const styles = makeStyles(c);

  const clothingCategories = useWardrobeCategories();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(item?.name || '');
  const [editCategory, setEditCategory] = useState<ClothingCategory>(item?.category || clothingCategories[0]);
  const [editSeason, setEditSeason] = useState<Season>(item?.season || 'All-Season');

  if (!item) return null;

  const isGenericName =
    !item.name ||
    item.name === 'Piece' ||
    item.name === 'Tops' ||
    item.name === 'Bottoms' ||
    item.name === 'Dresses' ||
    item.name === 'Shoes' ||
    item.name === 'Accessories' ||
    item.name.startsWith('Piece ') ||
    item.name.startsWith('Tops ') ||
    item.name.startsWith('Bottoms ') ||
    item.name.startsWith('Dresses ') ||
    item.name.startsWith('Shoes ') ||
    item.name.startsWith('Accessories ');

  const hasCustomName = !isGenericName;
  const categoryStyle = categoryAppearance(item.category, c);
  const wearCount = item.wearCount || 0;

  const handleFavoritePress = () => {
    void Haptics.selectionAsync();
    onToggleFavorite(item.id);
  };

  const handleLogWornPress = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (onLogWorn) {
      onLogWorn(item.id);
    }
  };

  const handleSaveEdit = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (onUpdate) {
      onUpdate(item.id, {
        name: editName.trim() || item.name,
        category: editCategory,
        season: editSeason,
      });
    }
    setIsEditing(false);
  };

  const handleDeletePress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    showAlert(
      'Remove Piece',
      hasCustomName
        ? `"${item.name}" will be deleted from your atelier.`
        : 'This piece will be deleted from your atelier.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            onClose();
            onRemove(item);
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View style={styles.cardModal}>
          {/* Close, Edit & Favorite Top Controls */}
          <View style={styles.topControls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close piece details"
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => [styles.glassControlBtn, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={20} color="#111111" />
            </Pressable>

            <View style={styles.topRightControls}>
              <Pressable
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setIsEditing((prev) => !prev);
                }}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.glassControlBtn,
                  isEditing && styles.glassControlActive,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name={isEditing ? 'checkmark' : 'pencil'}
                  size={18}
                  color="#111111"
                />
              </Pressable>

              <Pressable
                accessibilityLabel={item.favorite ? 'Remove from favorites' : 'Add to favorites'}
                onPress={handleFavoritePress}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.glassControlBtn,
                  item.favorite && styles.glassFavoriteActive,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name={item.favorite ? 'heart' : 'heart-outline'}
                  size={20}
                  color="#111111"
                />
              </Pressable>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
            {/* Hero Image */}
            <View style={[styles.heroImageWrap, { backgroundColor: categoryStyle.bg }]}>
              <Image source={{ uri: item.image }} style={styles.heroImage} resizeMode="contain" />
            </View>

            {/* Information Section */}
            <View style={styles.infoContent}>
              {isEditing ? (
                /* Edit Form */
                <View style={styles.editSection}>
                  <Text style={styles.editHeaderTitle}>Edit piece</Text>

                  <Text style={styles.fieldLabel}>PIECE NAME</Text>
                  <TextInput
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="e.g. Linen Blouse"
                    placeholderTextColor={c.onSurfaceVariant}
                    style={styles.editTextInput}
                  />

                  <Text style={styles.fieldLabel}>CATEGORY</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.editCategoryRow}>
                    {clothingCategories.map((cat) => (
                      <Pressable
                        key={cat}
                        onPress={() => setEditCategory(cat)}
                        style={[
                          styles.editChip,
                          editCategory === cat && styles.editChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.editChipText,
                            editCategory === cat && styles.editChipTextSelected,
                          ]}
                        >
                          {cat}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>

                  <Text style={styles.fieldLabel}>SEASON</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.editCategoryRow}>
                    {seasons.map((s) => (
                      <Pressable
                        key={s}
                        onPress={() => setEditSeason(s)}
                        style={[
                          styles.editChip,
                          editSeason === s && styles.editChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.editChipText,
                            editSeason === s && styles.editChipTextSelected,
                          ]}
                        >
                          {s}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>

                  <View style={styles.editActionRow}>
                    <BrutalButton label="Cancel" tone="paper" size="compact" onPress={() => setIsEditing(false)} style={styles.flex} />
                    <BrutalButton label="Save changes" size="compact" onPress={handleSaveEdit} style={styles.flex} />
                  </View>
                </View>
              ) : (
                /* View Mode */
                <>
                  {/* Pills Row */}
                  <View style={styles.pillsRow}>
                    <View
                      style={[
                        styles.categoryBadge,
                        { backgroundColor: categoryStyle.bg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.categoryBadgeText,
                          { color: '#111111' },
                        ]}
                      >
                        {item.category}
                      </Text>
                    </View>

                    {item.season && item.season !== 'All-Season' && (
                      <View style={styles.seasonPill}>
                        <Ionicons
                          name={SEASON_ICONS[item.season] || 'sparkles-outline'}
                          size={12}
                          color={c.onSurface}
                        />
                        <Text style={styles.seasonPillText}>{item.season}</Text>
                      </View>
                    )}

                    <View style={styles.wearCountPill}>
                      <Ionicons name="time-outline" size={12} color="#111111" />
                      <Text style={styles.wearCountText}>
                        {wearCount === 1 ? 'Worn 1 time' : `Worn ${wearCount} times`}
                      </Text>
                    </View>
                  </View>

                  {hasCustomName && <Text style={styles.title}>{item.name}</Text>}

                  {/* Actions Section */}
                  <View style={[styles.actionButtons, !hasCustomName && styles.actionButtonsOnly]}>
                    <BrutalButton label="Log as worn today" icon="sparkles" onPress={handleLogWornPress} stretch />
                    <BrutalButton
                      label={item.favorite ? 'Loved piece' : 'Add to favorites'}
                      icon={item.favorite ? 'heart' : 'heart-outline'}
                      tone={item.favorite ? 'pink' : 'paper'}
                      accessibilityLabel={item.favorite ? 'Remove from favorites' : 'Add to favorites'}
                      onPress={handleFavoritePress}
                      stretch
                    />
                    <Pressable
                      accessibilityRole="button"
                      onPress={handleDeletePress}
                      style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
                    >
                      <Ionicons name="trash-outline" size={17} color={c.error} />
                      <Text style={styles.deleteButtonText}>Delete piece</Text>
                    </Pressable>
                  </View>
                </>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: c.scrim,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: Platform.OS === 'ios' ? 48 : 24,
    },
    scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    cardModal: {
      width: '100%',
      maxWidth: 420,
      maxHeight: '92%',
      backgroundColor: c.cardBg,
      borderRadius: shapes.xxl,
      overflow: 'hidden',
      borderWidth: brutal.border,
      borderColor: c.ink,
      position: 'relative',
    },
    topControls: {
      position: 'absolute',
      top: 14,
      left: 14,
      right: 14,
      flexDirection: 'row',
      justifyContent: 'space-between',
      zIndex: 10,
    },
    topRightControls: { flexDirection: 'row', gap: 8 },
    glassControlBtn: {
      width: 40,
      height: 40,
      borderRadius: shapes.full,
      borderWidth: brutal.border,
      borderColor: '#111111',
      backgroundColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    glassControlActive: { backgroundColor: c.lime },
    glassFavoriteActive: { backgroundColor: c.pink },
    heroImageWrap: {
      width: '100%',
      height: 360,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 28,
      borderBottomWidth: brutal.border,
      borderColor: c.ink,
    },
    heroImage: { width: '100%', height: '100%', backgroundColor: 'transparent' },
    infoContent: { padding: 20 },
    pillsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 14 },
    categoryBadge: {
      borderRadius: shapes.full,
      borderWidth: brutal.border,
      borderColor: '#111111',
      paddingHorizontal: 11,
      paddingVertical: 4,
    },
    categoryBadgeText: { fontFamily: fonts.extraBold, fontSize: 12 },
    seasonPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: c.surface,
      borderRadius: shapes.full,
      borderWidth: brutal.border,
      borderColor: c.ink,
      paddingHorizontal: 11,
      paddingVertical: 4,
    },
    seasonPillText: { fontFamily: fonts.bold, color: c.onSurface, fontSize: 12 },
    wearCountPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: c.lime,
      borderRadius: shapes.full,
      borderWidth: brutal.border,
      borderColor: '#111111',
      paddingHorizontal: 11,
      paddingVertical: 4,
    },
    wearCountText: { fontFamily: fonts.extraBold, color: '#111111', fontSize: 12 },
    title: { fontFamily: fonts.extraBold, color: c.onSurface, fontSize: 30, letterSpacing: -1.2, marginBottom: 16 },
    actionButtons: { gap: 8 },
    actionButtonsOnly: { marginTop: 4 },
    deleteButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      height: 44,
      marginTop: 2,
    },
    deleteButtonText: { fontFamily: fonts.bold, color: c.error, fontSize: 14 },
    editSection: { gap: 10 },
    editHeaderTitle: { fontFamily: fonts.extraBold, color: c.onSurface, fontSize: 26, letterSpacing: -1, marginBottom: 4 },
    fieldLabel: { fontFamily: fonts.extraBold, color: c.onSurface, fontSize: 13, marginTop: 6 },
    editTextInput: {
      height: 48,
      borderRadius: shapes.lg,
      backgroundColor: c.surface,
      borderWidth: brutal.border,
      borderColor: c.ink,
      paddingHorizontal: 14,
      fontFamily: fonts.medium,
      color: c.onSurface,
      fontSize: 15,
    },
    editCategoryRow: { flexDirection: 'row', gap: 6, paddingVertical: 4 },
    editChip: {
      paddingHorizontal: 13,
      height: 36,
      justifyContent: 'center',
      borderRadius: shapes.full,
      backgroundColor: c.cardBg,
      borderWidth: brutal.border,
      borderColor: c.ink,
      marginRight: 6,
    },
    editChipSelected: { backgroundColor: c.lime, borderColor: '#111111' },
    editChipText: { fontFamily: fonts.bold, color: c.onSurface, fontSize: 13 },
    editChipTextSelected: { fontFamily: fonts.extraBold, color: '#111111' },
    editActionRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
    flex: { flex: 1 },
    pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  });
