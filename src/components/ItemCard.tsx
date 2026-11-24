import { memo, useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { formatSeason, itemDisplayName } from '../lib/format';
import type { Item } from '../types';
import { useTheme, fonts, shapes, type Palette } from '../theme';

type Props = {
  item: Item;
  catalogNo?: number;
  motionEnabled: boolean;
  onPress: () => void;
  onOpenMenu: () => void;
  onToggleFavorite: (id: string) => void;
};

export const ItemCard = memo(function ItemCard({ item, catalogNo, motionEnabled, onPress, onOpenMenu, onToggleFavorite }: Props) {
  const c = useTheme();
  const styles = makeStyles(c);
  const singleTap = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [heartScale] = useState(() => new Animated.Value(0));
  const [heartOpacity] = useState(() => new Animated.Value(0));

  useEffect(() => () => {
    if (singleTap.current) clearTimeout(singleTap.current);
  }, []);

  const handleFavoritePress = () => {
    void Haptics.selectionAsync();
    if (!item.favorite && motionEnabled) {
      heartScale.setValue(0);
      heartOpacity.setValue(1);
      Animated.sequence([
        Animated.spring(heartScale, { toValue: 1, friction: 5, useNativeDriver: true }),
        Animated.timing(heartOpacity, { toValue: 0, duration: 260, useNativeDriver: true }),
      ]).start();
    }
    onToggleFavorite(item.id);
  };

  const handleCardPress = () => {
    if (singleTap.current) {
      clearTimeout(singleTap.current);
      singleTap.current = null;
      handleFavoritePress();
      return;
    }
    singleTap.current = setTimeout(() => {
      singleTap.current = null;
      onPress();
    }, 240);
  };

  const displayName = itemDisplayName(item);
  const season = formatSeason(item.season);
  const metadata = (displayName === item.category ? season : `${item.category} — ${season}`).toUpperCase();
  const tagNo = catalogNo === undefined ? null : `Nº ${String(catalogNo).padStart(3, '0')}`;

  return (
    <View>
      <Pressable
        accessibilityLabel={`${displayName}, ${item.category}, ${season}`}
        accessibilityRole="button"
        accessibilityHint="Opens piece details"
        accessibilityActions={[{ name: 'showActions', label: 'Show piece actions' }]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'showActions') onOpenMenu();
        }}
        onPress={handleCardPress}
        onLongPress={() => {
          if (singleTap.current) clearTimeout(singleTap.current);
          singleTap.current = null;
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onOpenMenu();
        }}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <View style={styles.photo}>
          <Image source={{ uri: item.image }} style={styles.image} resizeMode="contain" />
          {tagNo && <Text style={styles.tagNo}>{tagNo}</Text>}
          <Animated.View
            pointerEvents="none"
            style={[styles.heart, { opacity: heartOpacity, transform: [{ scale: heartScale }] }]}
          >
            <Ionicons name="heart" size={52} color={c.accent} />
          </Animated.View>
        </View>
        <View style={styles.caption}>
          <View style={styles.eyelet} />
          <View style={styles.captionCopy}>
            <Text style={styles.name} numberOfLines={2}>{displayName}</Text>
            <Text style={styles.meta} numberOfLines={1}>{metadata}</Text>
          </View>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.favorite ? 'Unfavorite' : 'Favorite'} ${displayName}`}
        accessibilityState={{ selected: item.favorite }}
        onPress={handleFavoritePress}
        style={({ pressed }) => [styles.favoriteTarget, pressed && styles.pressed]}
      >
        <View style={styles.favoriteMark}>
          <Ionicons name={item.favorite ? 'heart' : 'heart-outline'} size={16} color={item.favorite ? c.accent : c.onSurfaceVariant} />
        </View>
      </Pressable>
    </View>
  );
});

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    photo: {
      width: '100%',
      aspectRatio: 4 / 5,
      backgroundColor: c.imageBg,
      borderRadius: shapes.sm,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 14,
    },
    image: { width: '100%', height: '100%' },
    tagNo: {
      position: 'absolute',
      left: 10,
      top: 10,
      fontFamily: fonts.mono,
      fontSize: 9.5,
      letterSpacing: 0.8,
      color: c.onSurfaceVariant,
    },
    heart: { position: 'absolute' },
    favoriteTarget: { position: 'absolute', top: 0, right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    favoriteMark: { width: 28, height: 28, borderRadius: 14, backgroundColor: c.surfaceContainerLowest, alignItems: 'center', justifyContent: 'center' },
    caption: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingTop: 10, paddingBottom: 4 },
    eyelet: { width: 7, height: 7, borderRadius: 4, borderWidth: 1, borderColor: c.onSurfaceVariant, marginTop: 5 },
    captionCopy: { flex: 1 },
    name: { fontFamily: fonts.medium, color: c.onSurface, fontSize: 14, lineHeight: 18, letterSpacing: -0.1 },
    meta: { fontFamily: fonts.mono, color: c.onSurfaceVariant, fontSize: 9.5, letterSpacing: 0.9, marginTop: 4 },
    pressed: { opacity: 0.75 },
  });
