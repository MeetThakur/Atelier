import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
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
import { SEASON_ICONS, seasons } from '../constants';
import type { ClothingCategory, NewItemDraft, Season } from '../types';
import { categoryAppearance, useWardrobeCategories } from '../lib/categories';
import { formatSeason } from '../lib/format';
import { pickImage, pickImages } from '../lib/images';
import { useTheme, fonts, shapes, type Palette } from '../theme';

type Props = {
  visible: boolean;
  initialPhotos?: string[];
  onClose: () => void;
  onAdd: (draft: NewItemDraft) => Promise<void>;
};

export function AddItemModal({ visible, ...props }: Props) {
  return visible ? <AddItemSheet {...props} /> : null;
}

function AddItemSheet({ initialPhotos, onClose, onAdd }: Omit<Props, 'visible'>) {
  const c = useTheme();
  const styles = makeStyles(c);

  const clothingCategories = useWardrobeCategories();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ClothingCategory>(() => clothingCategories[0]);
  const [season, setSeason] = useState<Season>('All-Season');
  const [photoUris, setPhotoUris] = useState<string[]>(() => initialPhotos ?? []);
  const [saving, setSaving] = useState(false);

  const handleCamera = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const uri = await pickImage(true);
    if (uri) {
      setPhotoUris([uri]);
    }
  };

  const handleLibrary = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const uris = await pickImages(8);
    if (uris.length > 0) {
      setPhotoUris(uris);
    }
  };

  const handleRemovePhoto = (index: number) => {
    void Haptics.selectionAsync();
    setPhotoUris((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCategorySelect = (cat: ClothingCategory) => {
    void Haptics.selectionAsync();
    setCategory(cat);
  };

  const handleSeasonSelect = (s: Season) => {
    void Haptics.selectionAsync();
    setSeason(s);
  };

  const handleAdd = async () => {
    if (photoUris.length === 0 || saving) return;
    setSaving(true);
    try {
      await onAdd({
        photoUris,
        name,
        category,
        season,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setName('');
      setPhotoUris([]);
      onClose();
    } catch {
      Alert.alert('Could not save', 'Something went wrong while storing the photo. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const hasPhotos = photoUris.length > 0;

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={styles.scrim} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.headerRow}>
            <Text accessibilityRole="header" style={styles.title}>Add piece</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close add piece"
              onPress={onClose}
              hitSlop={10}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={20} color={c.onSurfaceVariant} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            {/* Photo Selection */}
            {hasPhotos ? (
              <View style={styles.photoContainer}>
                {photoUris.length === 1 ? (
                  <View style={styles.singlePhotoWrap}>
                    <Image source={{ uri: photoUris[0] }} style={styles.singlePhoto} />
                    <Pressable
                      onPress={() => handleRemovePhoto(0)}
                      style={styles.removePhotoButton}
                    >
                      <Ionicons name="close-circle" size={24} color="#FFFFFF" />
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.multiPhotoWrap}>
                    <View style={styles.multiPhotoHeader}>
                      <Text style={styles.multiPhotoCount}>
                        {photoUris.length} photos selected
                      </Text>
                      <Pressable onPress={() => setPhotoUris([])}>
                        <Text style={styles.clearAllText}>Clear all</Text>
                      </Pressable>
                    </View>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.thumbnailRow}
                    >
                      {photoUris.map((uri, index) => (
                        <View key={`${uri}-${index}`} style={styles.thumbWrapper}>
                          <Image source={{ uri }} style={styles.thumbnail} />
                          <Pressable
                            onPress={() => handleRemovePhoto(index)}
                            style={styles.removeThumbButton}
                          >
                            <Ionicons name="close" size={12} color="#FFFFFF" />
                          </Pressable>
                        </View>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.photoSourceCards}>
                <Pressable
                  accessibilityRole="button"
                  onPress={handleLibrary}
                  style={({ pressed }) => [styles.sourceCard, pressed && styles.pressed]}
                >
                  <View style={styles.sourceIcon}>
                    <Ionicons name="images-outline" size={24} color={c.accent} />
                  </View>
                  <Text style={styles.sourceCardTitle}>Photo library</Text>
                  <Text style={styles.sourceCardHint}>Batch select up to 8</Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={handleCamera}
                  style={({ pressed }) => [styles.sourceCard, pressed && styles.pressed]}
                >
                  <View style={styles.sourceIcon}>
                    <Ionicons name="camera-outline" size={24} color={c.accent} />
                  </View>
                  <Text style={styles.sourceCardTitle}>Camera</Text>
                  <Text style={styles.sourceCardHint}>Photograph a piece</Text>
                </Pressable>
              </View>
            )}

            {/* Name Input */}
            <View style={styles.inputWrapper}>
              <Text style={styles.fieldLabel}>Piece name (optional)</Text>
              <TextInput
                accessibilityLabel="Piece name"
                value={name}
                onChangeText={setName}
                placeholder="e.g. Linen shirt"
                placeholderTextColor={c.onSurfaceVariant}
                style={styles.textInput}
              />
            </View>

            {/* Category Selector */}
            <View style={styles.categorySection}>
              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.categoryGrid}>
                {clothingCategories.map((cat) => {
                  const isSelected = cat === category;
                  const catColor = categoryAppearance(cat, c);

                  return (
                    <Pressable
                      key={cat}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => handleCategorySelect(cat)}
                      style={({ pressed }) => [
                        styles.categoryTile,
                        isSelected
                          ? { backgroundColor: catColor.bg, borderColor: catColor.color }
                          : styles.categoryTileUnselected,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Ionicons
                        name={catColor.icon}
                        size={18}
                        color={isSelected ? catColor.color : c.onSurfaceVariant}
                      />
                      <Text
                        style={[
                          styles.categoryTileText,
                          isSelected
                            ? [styles.categoryTileTextSelected, { color: catColor.color }]
                            : styles.categoryTileTextUnselected,
                        ]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Season Selector */}
            <View style={styles.formSection}>
              <Text style={styles.fieldLabel}>Season</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.seasonRow}
              >
                {seasons.map((s) => {
                  const isSelected = s === season;
                  const iconName = SEASON_ICONS[s];

                  return (
                    <Pressable
                      key={s}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => handleSeasonSelect(s)}
                      style={({ pressed }) => [
                        styles.seasonChip,
                        isSelected ? styles.seasonChipSelected : styles.seasonChipUnselected,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Ionicons
                        name={iconName}
                        size={15}
                        color={isSelected ? c.onPrimaryContainer : c.onSurfaceVariant}
                      />
                      <Text
                        style={[
                          styles.seasonChipText,
                          isSelected
                            ? styles.seasonChipTextSelected
                            : styles.seasonChipTextUnselected,
                        ]}
                      >
                        {formatSeason(s)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Actions */}
            <View style={styles.actionsRow}>
              <Pressable
                onPress={onClose}
                style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={handleAdd}
                disabled={!hasPhotos || saving}
                style={({ pressed }) => [
                  styles.saveButton,
                  (!hasPhotos || saving) && styles.saveButtonDisabled,
                  pressed && styles.pressed,
                ]}
              >
                {saving ? (
                  <ActivityIndicator color={c.onPrimary} size="small" />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {hasPhotos && photoUris.length > 1
                      ? `Add ${photoUris.length} pieces`
                      : 'Add piece'}
                  </Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: c.scrim,
    },
    scrim: {
      flex: 1,
    },
    sheet: {
      backgroundColor: c.surfaceContainerLow,
      borderTopLeftRadius: shapes.xxl,
      borderTopRightRadius: shapes.xxl,
      paddingTop: 12,
      paddingHorizontal: 24,
      paddingBottom: Platform.OS === 'ios' ? 36 : 24,
      maxHeight: '90%',
    },
    handle: {
      alignSelf: 'center',
      width: 32,
      height: 4,
      borderRadius: 2,
      backgroundColor: c.outlineVariant,
      marginBottom: 16,
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 20,
    },
    title: {
      fontFamily: fonts.editorial,
      color: c.onSurface,
      fontSize: 42,
      includeFontPadding: false,
    },
    closeButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scrollContent: {
      paddingBottom: 16,
    },
    photoSourceCards: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 20,
    },
    sourceCard: {
      flex: 1,
      backgroundColor: c.surfaceContainerHigh,
      borderRadius: 2,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.outline,
      paddingVertical: 14,
      paddingHorizontal: 12,
      alignItems: 'flex-start',
      justifyContent: 'center',
    },
    sourceIcon: {
      alignItems: 'flex-start',
      marginBottom: 8,
    },
    sourceCardTitle: {
      fontFamily: fonts.bold,
      color: c.onSurface,
      fontSize: 14,
      marginBottom: 2,
    },
    sourceCardHint: {
      fontFamily: fonts.medium,
      color: c.onSurfaceVariant,
      fontSize: 11.5,
    },
    photoContainer: {
      marginBottom: 20,
    },
    singlePhotoWrap: {
      height: 200,
      borderRadius: shapes.xl,
      overflow: 'hidden',
      position: 'relative',
      backgroundColor: c.surfaceContainerHighest,
    },
    singlePhoto: {
      width: '100%',
      height: '100%',
      resizeMode: 'cover',
    },
    removePhotoButton: {
      position: 'absolute',
      top: 10,
      right: 10,
      backgroundColor: 'rgba(0,0,0,0.6)',
      borderRadius: 14,
    },
    multiPhotoWrap: {
      backgroundColor: c.surfaceContainerHigh,
      borderRadius: shapes.lg,
      borderWidth: 1,
      borderColor: c.outlineVariant,
      padding: 14,
    },
    multiPhotoHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 10,
    },
    multiPhotoCount: {
      fontFamily: fonts.bold,
      color: c.onSurface,
      fontSize: 13.5,
    },
    clearAllText: {
      fontFamily: fonts.bold,
      color: c.primary,
      fontSize: 12.5,
    },
    thumbnailRow: {
      gap: 10,
    },
    thumbWrapper: {
      position: 'relative',
      width: 72,
      height: 92,
      borderRadius: shapes.md,
      overflow: 'hidden',
    },
    thumbnail: {
      width: '100%',
      height: '100%',
    },
    removeThumbButton: {
      position: 'absolute',
      top: 4,
      right: 4,
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: 'rgba(0,0,0,0.7)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    inputWrapper: {
      marginBottom: 18,
    },
    fieldLabel: {
      fontFamily: fonts.monoMedium,
      color: c.onSurfaceVariant,
      fontSize: 10.5,
      letterSpacing: 1.4,
      textTransform: 'uppercase',
      marginBottom: 8,
    },
    textInput: {
      height: 52,
      borderRadius: shapes.md,
      backgroundColor: c.surfaceContainerHigh,
      borderWidth: 1,
      borderColor: c.outlineVariant,
      paddingHorizontal: 16,
      fontFamily: fonts.medium,
      color: c.onSurface,
      fontSize: 15,
    },
    categorySection: {
      marginBottom: 18,
    },
    categoryGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    categoryTile: {
      flex: 1,
      minWidth: '45%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      height: 44,
      borderRadius: shapes.md,
      borderWidth: 1,
    },
    categoryTileSelected: {
      backgroundColor: c.secondaryContainer,
      borderColor: 'transparent',
    },
    categoryTileUnselected: {
      backgroundColor: c.surfaceContainerHigh,
      borderColor: c.outlineVariant,
    },
    categoryTileText: {
      fontSize: 13.5,
    },
    categoryTileTextSelected: {
      fontFamily: fonts.bold,
      color: c.onSecondaryContainer,
    },
    categoryTileTextUnselected: {
      fontFamily: fonts.semiBold,
      color: c.onSurfaceVariant,
    },
    formSection: {
      marginBottom: 22,
    },
    seasonRow: {
      flexDirection: 'row',
      gap: 8,
    },
    seasonChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 38,
      paddingHorizontal: 12,
      borderRadius: shapes.full,
      borderWidth: 1,
    },
    seasonChipSelected: {
      backgroundColor: c.primaryContainer,
      borderColor: 'transparent',
    },
    seasonChipUnselected: {
      backgroundColor: c.surfaceContainerHigh,
      borderColor: c.outlineVariant,
    },
    seasonChipText: {
      fontSize: 12.5,
    },
    seasonChipTextSelected: {
      fontFamily: fonts.bold,
      color: c.onPrimaryContainer,
    },
    seasonChipTextUnselected: {
      fontFamily: fonts.medium,
      color: c.onSurfaceVariant,
    },
    actionsRow: {
      flexDirection: 'row',
      gap: 12,
      alignItems: 'center',
      marginTop: 8,
    },
    cancelButton: {
      flex: 1,
      minHeight: 48,
      borderRadius: 2,
      backgroundColor: c.surfaceContainerHigh,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelButtonText: {
      fontFamily: fonts.monoMedium,
      letterSpacing: 1.3,
      textTransform: 'uppercase',
      color: c.onSurfaceVariant,
      fontSize: 12.5,
    },
    saveButton: {
      flex: 1.6,
      minHeight: 48,
      borderRadius: shapes.sm,
      backgroundColor: c.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    saveButtonDisabled: {
      opacity: 0.38,
    },
    saveButtonText: {
      fontFamily: fonts.monoMedium,
      letterSpacing: 1.3,
      textTransform: 'uppercase',
      color: c.onPrimary,
      fontSize: 12.5,
    },
    pressed: {
      opacity: 0.75,
      transform: [{ scale: 0.97 }],
    },
  });
