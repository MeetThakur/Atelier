import { memo, useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { formatSeason, itemDisplayName } from '../lib/format';
import { categoryAppearance } from '../lib/categories';
import type { Item } from '../types';
import { useTheme, brutal, fonts, shapes, type Palette } from '../theme';
import { BrutalBox, Sticker } from './Brutal';

type Props = {
  item: Item;
  tilt?: number;
  motionEnabled: boolean;
  onPress: () => void;
  onOpenMenu: () => void;
  onToggleFavorite: (id: string) => void;
};

export const ItemCard = memo(function ItemCard({ item, tilt = 0, motionEnabled, onPress, onOpenMenu, onToggleFavorite }: Props) {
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
        Animated.spring(heartScale, { toValue: 1, friction: 4, useNativeDriver: true }),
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
  const tone = categoryAppearance(item.category, c);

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
        <BrutalBox>
          <View style={[styles.photo, { backgroundColor: tone.bg }]}>
            <Image source={{ uri: item.image }} style={styles.image} resizeMode="contain" />
            <Animated.View
              pointerEvents="none"
              style={[styles.heart, { opacity: heartOpacity, transform: [{ scale: heartScale }, { rotate: `${tilt * 2}deg` }] }]}
            >
              <Sticker label="LOVE IT!" rotate={-8} />
            </Animated.View>
          </View>
          <View style={styles.caption}>
            <Text style={styles.name} numberOfLines={1}>{displayName}</Text>
            <Text style={styles.meta} numberOfLines={1}>{metadata}</Text>
          </View>
        </BrutalBox>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.favorite ? 'Unfavorite' : 'Favorite'} ${displayName}`}
        accessibilityState={{ selected: item.favorite }}
        onPress={handleFavoritePress}
        hitSlop={6}
        style={({ pressed }) => [styles.favoriteTarget, pressed && styles.pressed]}
      >
        {item.favorite ? (
          <Sticker label="LOVE" small rotate={10 + tilt} />
        ) : (
          <View style={styles.favoriteMark}>
            <Ionicons name="heart-outline" size={16} color="#111111" />
          </View>
        )}
      </Pressable>
    </View>
  );
});

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    photo: {
      width: '100%',
      aspectRatio: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16,
      borderBottomWidth: brutal.border,
      borderColor: c.ink,
    },
    image: { width: '100%', height: '100%' },
    heart: { position: 'absolute' },
    favoriteTarget: { position: 'absolute', top: 6, right: 0, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    favoriteMark: {
      width: 32,
      height: 32,
      borderRadius: shapes.full,
      borderWidth: brutal.border,
      borderColor: '#111111',
      backgroundColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    caption: { paddingHorizontal: 12, paddingTop: 9, paddingBottom: 11, gap: 2 },
    name: { fontFamily: fonts.extraBold, color: c.onSurface, fontSize: 15, letterSpacing: -0.3 },
    meta: { fontFamily: fonts.medium, color: c.onSurfaceVariant, fontSize: 12 },
    pressed: { opacity: 0.85 },
  });
