import {
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { formatSeason, itemDisplayName } from '../lib/format';
import type { Item } from '../types';
import { categoryAppearance } from '../lib/categories';
import { useTheme, brutal, fonts, shapes, type Palette } from '../theme';
import { showAlert } from './AlertHost';

type Props = {
  item: Item | null;
  visible: boolean;
  onClose: () => void;
  onOpenDetails: (item: Item) => void;
  onToggleFavorite: (id: string) => void;
  onRemove: (item: Item) => void;
};

export function ItemActionSheet({
  item,
  visible,
  onClose,
  onOpenDetails,
  onToggleFavorite,
  onRemove,
}: Props) {
  const c = useTheme();
  const styles = makeStyles(c);

  if (!item) return null;

  const isGenericName =
    !item.name ||
    item.name === 'Piece' ||
    item.name === 'Tops' ||
    item.name === 'Bottoms' ||
    item.name === 'Dresses' ||
    item.name === 'Shoes' ||
    item.name.startsWith('Piece ') ||
    item.name.startsWith('Tops ') ||
    item.name.startsWith('Bottoms ') ||
    item.name.startsWith('Dresses ') ||
    item.name.startsWith('Shoes ');

  const hasCustomName = !isGenericName;

  const handleDetails = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onClose();
    onOpenDetails(item);
  };

  const handleFavorite = () => {
    void Haptics.selectionAsync();
    onToggleFavorite(item.id);
    onClose();
  };

  const handleDelete = () => {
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
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.scrim} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />

          {/* Piece Header Preview */}
          <View style={styles.previewRow}>
            <View style={[styles.thumbFrame, { backgroundColor: categoryAppearance(item.category, c).bg }]}>
              <Image source={{ uri: item.image }} style={styles.thumb} resizeMode="contain" />
            </View>
            <View style={styles.previewInfo}>
              <Text style={styles.pieceName} numberOfLines={1}>{itemDisplayName(item)}</Text>
              <Text style={styles.pieceSeason}>{formatSeason(item.season)}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Action Menu Rows */}
          <View style={styles.actionsList}>
            <Pressable
              accessibilityRole="button"
              onPress={handleDetails}
              style={({ pressed }) => [styles.actionRow, pressed && styles.rowPressed]}
            >
              <View style={styles.iconCircle}>
                <Ionicons name="expand-outline" size={18} color={c.onSurface} />
              </View>
              <Text style={styles.actionLabel}>View details</Text>
              <Ionicons name="chevron-forward" size={16} color={c.onSurfaceVariant} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={handleFavorite}
              style={({ pressed }) => [styles.actionRow, pressed && styles.rowPressed]}
            >
              <View style={[styles.iconCircle, item.favorite && styles.favoriteCircle]}>
                <Ionicons
                  name={item.favorite ? 'heart' : 'heart-outline'}
                  size={18}
                  color={item.favorite ? '#111111' : c.onSurface}
                />
              </View>
              <Text style={styles.actionLabel}>
                {item.favorite ? 'Remove from favorites' : 'Add to favorites'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={handleDelete}
              style={({ pressed }) => [
                styles.actionRow,
                styles.deleteActionRow,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={[styles.iconCircle, styles.deleteIconCircle]}>
                <Ionicons name="trash-outline" size={18} color="#111111" />
              </View>
              <Text style={[styles.actionLabel, styles.deleteLabel]}>Delete piece</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: c.scrim },
    scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    sheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: shapes.xxl,
      borderTopRightRadius: shapes.xxl,
      paddingTop: 12,
      paddingHorizontal: 20,
      paddingBottom: Platform.OS === 'ios' ? 36 : 24,
      borderWidth: brutal.border,
      borderBottomWidth: 0,
      borderColor: c.ink,
    },
    handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: c.ink, marginBottom: 16 },
    previewRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    thumbFrame: {
      width: 60,
      height: 60,
      borderRadius: shapes.lg,
      borderWidth: brutal.border,
      borderColor: c.ink,
      padding: 4,
      alignItems: 'center',
      justifyContent: 'center',
    },
    thumb: { width: '100%', height: '100%' },
    previewInfo: { flex: 1 },
    pieceName: { fontFamily: fonts.extraBold, color: c.onSurface, fontSize: 22, letterSpacing: -0.7, marginBottom: 2 },
    pieceSeason: { fontFamily: fonts.medium, color: c.onSurfaceVariant, fontSize: 13 },
    divider: { height: 0, marginVertical: 8 },
    actionsList: { gap: 10 },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: shapes.lg,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.cardBg,
      gap: 12,
    },
    rowPressed: { opacity: 0.7 },
    iconCircle: {
      width: 36,
      height: 36,
      borderRadius: shapes.full,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    favoriteCircle: { backgroundColor: c.pink, borderColor: '#111111' },
    actionLabel: { flex: 1, fontFamily: fonts.bold, color: c.onSurface, fontSize: 15 },
    deleteActionRow: { marginTop: 2 },
    deleteIconCircle: { backgroundColor: c.pink, borderColor: '#111111' },
    deleteLabel: { color: c.onSurface },
  });
