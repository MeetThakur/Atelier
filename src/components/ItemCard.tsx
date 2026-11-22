import { memo, useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { formatSeason, itemDisplayName } from '../lib/format';
import type { Item } from '../types';
import { useTheme, fonts, type Palette } from '../theme';

type Props = {
  item: Item;
  motionEnabled: boolean;
  onPress: () => void;
  onOpenMenu: () => void;
  onToggleFavorite: (id: string) => void;
};

export const ItemCard = memo(function ItemCard({ item, motionEnabled, onPress, onOpenMenu, onToggleFavorite }: Props) {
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
  const metadata = displayName === item.category ? season : `${item.category} · ${season}`;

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
          <Animated.View
            pointerEvents="none"
            style={[styles.heart, { opacity: heartOpacity, transform: [{ scale: heartScale }] }]}
          >
            <Ionicons name="heart" size={48} color={c.accent} />
          </Animated.View>
        </View>
        <View style={styles.caption}>
          <Text style={styles.name} numberOfLines={2}>{displayName}</Text>
          <Text style={styles.meta}>{metadata}</Text>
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
          <Ionicons name={item.favorite ? 'heart' : 'heart-outline'} size={17} color={item.favorite ? c.accent : c.onSurface} />
        </View>
      </Pressable>
    </View>
  );
});

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    photo: {
      width: '100%',
      aspectRatio: 3 / 4,
      backgroundColor: c.imageBg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    image: { width: '100%', height: '100%' },
    heart: { position: 'absolute' },
    favoriteTarget: { position: 'absolute', top: 3, right: 3, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    favoriteMark: { width: 32, height: 32, borderRadius: 2, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' },
    caption: { paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.outline },
    name: { fontFamily: fonts.semiBold, color: c.onSurface, fontSize: 14 },
    meta: { fontFamily: fonts.regular, color: c.onSurfaceVariant, fontSize: 11, marginTop: 3 },
    pressed: { opacity: 0.7 },
  });
