import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { itemDisplayName, plural } from '../lib/format';
import { leadColor, lookToPlaced } from '../lib/outfits';
import { headToToe } from '../screens/dayColors';
import { tonesFrom } from '../lib/tones';
import { useAtelier } from '../store/atelier';
import { space, useTheme, useThemeMode } from '../theme';
import type { Item, SavedOutfit } from '../types';
import { showAlert } from '../ui/AlertHost';
import { Button, IconButton } from '../ui/Button';
import { covered } from '../ui/covered';
import { Garment } from '../ui/Garment';
import { LookFlat } from '../ui/LookFlat';
import { Press } from '../ui/Press';
import { Stage } from '../ui/Stage';
import { dismissToast, showToast } from '../ui/Toast';
import { Type } from '../ui/Type';
import { useBack } from '../ui/useBack';
import { useToday } from '../ui/useToday';
import { NameSheet } from './Board';

type Props = { look: SavedOutfit; hidden: boolean; onClose: () => void; onEdit: () => void; onOpenPiece: (item: Item) => void };

export function LookDetail({ look, hidden, onClose, onEdit, onOpenPiece }: Props) {
  const c = useTheme();
  const { isDark } = useThemeMode();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { items, looks, logs, palettes, setDay, saveLook, removeLook, putBackLook, discardPhotos } = useAtelier();
  const card = useRef<View>(null);
  const [sharing, setSharing] = useState(false);
  const [renaming, setRenaming] = useState(false);
  useBack(onClose);

  const placed = lookToPlaced(look, items);
  const tones = tonesFrom(leadColor(placed, palettes), isDark);
  const pieces = look.pieces.flatMap((piece) => items.find((item) => item.id === piece.itemId) ?? []);
  const unique = headToToe(pieces.filter((item, index) => pieces.indexOf(item) === index));
  const missing = look.pieces.length - pieces.length;
  const today = useToday();
  const log = logs[today];
  const wearing = unique.length > 0 && unique.every((item) => log?.pieceIds.includes(item.id));
  const stageHeight = Math.round(height * 0.62);

  const wear = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setDay(today, unique.map((item) => item.id), look.name);
    showToast(log ? 'Today’s outfit replaced' : 'Logged for today', {
      action: { label: 'Undo', onPress: () => setDay(today, log?.pieceIds ?? [], log?.outfitName) },
    });
  };

  const share = async () => {
    setSharing(true);
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: look.name });
      else showAlert('Sharing isn’t available', 'This phone has no app that can share an image.');
    } catch {
      showAlert('Couldn’t make the image', 'Try again in a moment.');
    } finally {
      setSharing(false);
    }
  };

  const remove = () => {
    const index = looks.findIndex((candidate) => candidate.id === look.id);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    dismissToast();
    removeLook(look.id);
    onClose();
    showToast('Look deleted', {
      action: { label: 'Undo', onPress: () => putBackLook(look, index) },
      onExpire: () => discardPhotos(look.pieces.map((piece) => piece.image)),
    });
  };

  return (
    <Animated.View entering={FadeIn.duration(260).reduceMotion(ReduceMotion.System)} exiting={FadeOut.duration(180).reduceMotion(ReduceMotion.System)} style={[StyleSheet.absoluteFill, styles.root, { backgroundColor: c.bg }]} accessibilityViewIsModal {...covered(hidden)}>
      <View style={styles.flex} {...covered(renaming)}>
        <View ref={card} collapsable={false} style={[styles.card, { width, height: width * 1.25, backgroundColor: tones.stage }]}>
          <LookFlat placed={placed} width={width * 0.8} height={width * 1.02} shadow="soft" />
          <Type variant="label" color={tones.ink} style={styles.mark}>Atelier</Type>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} style={{ backgroundColor: c.bg }}>
          <View style={{ height: stageHeight }}>
            <Stage color={tones.stage} />
            <Animated.View entering={FadeIn.duration(420).delay(60).reduceMotion(ReduceMotion.System)} style={[styles.flat, { paddingTop: insets.top + 50 }]}>
              <LookFlat placed={placed} width={width * 0.86} height={stageHeight - insets.top - 78} shadow="lifted" />
            </Animated.View>
          </View>

          <View style={styles.body}>
            <Press accessibilityLabel={`Rename ${look.name}`} onPress={() => setRenaming(true)}><Type variant="display" style={styles.lookName}>{look.name}</Type></Press>
            <Type color={c.ink2} style={styles.meta}>
              {plural(unique.length, 'piece')}{missing > 0 ? `. ${missing} no longer in your closet` : ''}
            </Type>
            <View style={styles.actions}>
              <Button label={wearing ? 'Wearing today' : 'Wear today'} icon={wearing ? 'check' : undefined} disabled={wearing || unique.length === 0} onPress={wear} style={styles.flex} />
              <Button label="Edit" icon="pencil" tone="soft" disabled={unique.length === 0} onPress={onEdit} />
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {unique.map((item) => (
              <Press key={item.id} accessibilityLabel={`Open ${itemDisplayName(item)}`} onPress={() => onOpenPiece(item)} style={styles.piece}>
                <View style={[styles.tile, { backgroundColor: tonesFrom(palettes[item.image]?.main, isDark).tile }]}><Garment uri={item.image} style={styles.image} /></View>
                <Type variant="small" numberOfLines={1} style={styles.name}>{itemDisplayName(item)}</Type>
              </Press>
            ))}
          </ScrollView>

          <View style={[styles.actions, styles.body]}>
            <Button label="Share" icon="share" tone="soft" busy={sharing} disabled={placed.length === 0} onPress={share} style={styles.flex} />
            <Button label="Delete" icon="trash" tone="danger" onPress={remove} style={styles.flex} />
          </View>
        </ScrollView>

        <IconButton icon="close" label="Close" color={tones.ink} background={tones.veil} onPress={onClose} style={[styles.close, { top: insets.top + 6 }]} />
      </View>
      {renaming && <NameSheet initial={look.name} title="Rename" onClose={() => setRenaming(false)} onSave={(name) => saveLook({ ...look, name })} />}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 18 },
  flex: { flex: 1 },
  card: { position: 'absolute', top: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  mark: { position: 'absolute', bottom: 20, alignSelf: 'center' },
  flat: { flex: 1, alignItems: 'center' },
  body: { paddingHorizontal: space.gutter },
  lookName: { marginTop: 24 },
  meta: { marginTop: 4 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 22 },
  rail: { paddingHorizontal: space.gutter, gap: 2, paddingTop: 30, paddingBottom: 8 },
  piece: { width: 124 },
  tile: { width: 124, height: 156, alignItems: 'center', justifyContent: 'center' },
  image: { width: 98, height: 126 },
  name: { marginTop: 8, marginRight: 8 },
  close: { position: 'absolute', right: space.gutter - 4 },
});
