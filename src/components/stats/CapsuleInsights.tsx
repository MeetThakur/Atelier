import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme, fonts, type Palette } from '../../theme';
import { BrutalBox, Sticker } from '../Brutal';
import type { Item } from '../../types';
import type { WardrobeInsight } from './statsTypes';

type Props = {
  items: Item[];
  itemWearCounts?: Record<string, number>;
};

export function CapsuleInsights({ items, itemWearCounts }: Props) {
  const c = useTheme();
  const styles = makeStyles(c);

  const insights = useMemo(() => {
    const list: WardrobeInsight[] = [];
    if (items.length === 0) return list;

    const tops = items.filter((i) => i.category === 'Tops').length;
    const bottoms = items.filter((i) => i.category === 'Bottoms').length;
    const shoes = items.filter((i) => i.category === 'Shoes').length;
    const dresses = items.filter((i) => i.category === 'Dresses').length;
    const favorites = items.filter((i) => i.favorite).length;
    const unworn = items.filter((i) => {
      const count = itemWearCounts ? itemWearCounts[i.id] : i.wearCount;
      return !count || count === 0;
    }).length;

    // Capsule Balance Rule
    if (tops > 0 && bottoms > 0) {
      const ratio = tops / bottoms;
      if (ratio >= 1.5 && ratio <= 2.5) {
        list.push({
          id: 'ratio-ideal',
          title: 'A balanced capsule',
          body: `You maintain a balanced ${tops} Tops to ${bottoms} Bottoms ratio (ideal 2:1 capsule proportion).`,
          icon: 'sparkles-outline',
          tag: 'HARMONY',
          tone: 'sage',
        });
      } else if (ratio < 1.0) {
        list.push({
          id: 'ratio-bottom-heavy',
          title: 'Room for more tops',
          body: `You have more bottoms (${bottoms}) than tops (${tops}). Adding 2-3 versatile shirts or knits will unlock new looks.`,
          icon: 'shirt-outline',
          tag: 'STYLING TIP',
          tone: 'gold',
        });
      } else if (ratio > 3.0) {
        list.push({
          id: 'ratio-top-heavy',
          title: 'Anchor pieces needed',
          body: `You have ${tops} tops for only ${bottoms} bottoms. A pair of tailored trousers or classic denim will multiply outfits.`,
          icon: 'layers-outline',
          tag: 'CAPSULE GAP',
          tone: 'terracotta',
        });
      }
    }

    // Unworn rotation insight
    if (unworn > 0 && unworn >= items.length * 0.4) {
      list.push({
        id: 'unworn-rotation',
        title: 'Pieces waiting their turn',
        body: `${unworn} pieces in your atelier have not been styled yet. Try drafting a look with them on the Studio Canvas.`,
        icon: 'time-outline',
        tag: 'ROTATION',
        tone: 'plum',
      });
    }

    // Favorite staples
    if (favorites >= 3) {
      list.push({
        id: 'staples-defined',
        title: 'Your signature pieces',
        body: `${favorites} wardrobe staples marked as favorites form the backbone of your daily personal lookbook.`,
        icon: 'heart-outline',
        tag: 'CURATION',
        tone: 'gold',
      });
    }

    // Dresses one-piece looks
    if (dresses >= 2) {
      list.push({
        id: 'dresses-foundation',
        title: 'One-piece versatility',
        body: `You have ${dresses} statement dresses for instant head-to-toe styling on the Studio Canvas.`,
        icon: 'sparkles-outline',
        tag: 'VERSATILITY',
        tone: 'plum',
      });
    }

    // Shoes foundation
    if (shoes === 0 && items.length >= 4) {
      list.push({
        id: 'shoes-missing',
        title: 'Complete the flatlay',
        body: 'Photograph shoes to compose complete head-to-toe lookbook exports on the Studio Canvas.',
        icon: 'footsteps-outline',
        tag: 'ESSENTIAL',
        tone: 'terracotta',
      });
    }

    return list;
  }, [items, itemWearCounts]);

  if (insights.length === 0) return null;

  const tones = [c.catTopsBg, c.catBottomsBg, c.catDressesBg, c.catShoesBg, c.catAccessoriesBg];

  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>Stylist notes</Text>

      <View style={styles.insightsList}>
        {insights.map((insight, index) => (
          <BrutalBox key={insight.id} background={tones[index % tones.length]} contentStyle={styles.insightCard}>
            <Sticker label={insight.tag} tone="paper" small rotate={index % 2 === 0 ? -3 : 3} style={styles.tag} />
            <Text style={styles.insightTitle}>{insight.title}</Text>
            <Text style={styles.insightBody}>{insight.body}</Text>
          </BrutalBox>
        ))}
      </View>
    </View>
  );
}

function makeStyles(c: Palette) {
  return StyleSheet.create({
    container: { marginBottom: 28 },
    sectionTitle: { fontFamily: fonts.extraBold, fontSize: 28, letterSpacing: -1.1, color: c.onSurface, marginBottom: 12 },
    insightsList: { gap: 12 },
    insightCard: { padding: 16 },
    tag: { marginBottom: 10 },
    insightTitle: { fontFamily: fonts.extraBold, fontSize: 19, letterSpacing: -0.5, color: '#111111', marginBottom: 4 },
    insightBody: { fontFamily: fonts.medium, fontSize: 14, color: '#2E2E2E', lineHeight: 20 },
  });
}
