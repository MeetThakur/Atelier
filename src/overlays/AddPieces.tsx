import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInRight, FadeOut, FadeOutLeft, ReduceMotion, SlideInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { seasons } from '../constants';
import { preparePhoto, type Prepared } from '../lib/files';
import { formatSeason, plural } from '../lib/format';
import { colorName, readPalette } from '../lib/palette';
import { singular } from '../lib/roles';
import { tonesFrom } from '../lib/tones';
import { useAtelier } from '../store/atelier';
import { fonts, space, useThemeMode } from '../theme';
import type { PieceDraft, Season } from '../types';
import { showAlert } from '../ui/AlertHost';
import { Button, Chip, IconButton } from '../ui/Button';
import { Garment } from '../ui/Garment';
import { Stage } from '../ui/Stage';
import { showToast } from '../ui/Toast';
import { Type } from '../ui/Type';
import { useBack } from '../ui/useBack';

type Ready = Prepared & { main: string | null };

type Props = { photos: string[]; onClose: () => void; onDone: (count: number) => void };

export function AddPieces({ photos, onClose, onDone }: Props) {
  const { isDark } = useThemeMode();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { categories, addPieces } = useAtelier();
  const [ready, setReady] = useState<Record<number, Ready>>({});
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState<Record<number, PieceDraft>>({});
  const [name, setName] = useState('');
  const [season, setSeason] = useState<Season>('All-Season');
  const [details, setDetails] = useState(false);
  const [saving, setSaving] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    void (async () => {
      let lift = true;
      for (let i = 0; i < photos.length; i++) {
        if (!mounted.current) return;
        const prepared = await preparePhoto(photos[i], lift).catch((): Prepared => ({ uri: photos[i], cutout: false, waiting: false }));
        if (prepared.waiting) lift = false;
        const palette = await readPalette(prepared.uri);
        if (!mounted.current) return;
        setReady((current) => ({ ...current, [i]: { ...prepared, main: palette?.main ?? null } }));
      }
    })();
    return () => {
      mounted.current = false;
    };
  }, [photos]);

  const leave = useCallback(() => {
    if (saving) return;
    if (Object.keys(drafts).length === 0) return onClose();
    showAlert('Leave without saving?', `${plural(Object.keys(drafts).length, 'piece')} won’t be added.`, [
      { text: 'Keep going', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: onClose },
    ]);
  }, [drafts, onClose, saving]);
  useBack(leave);

  const current = ready[index];
  const tones = tonesFrom(current?.main, isDark);
  const last = index === photos.length - 1;

  const waiting = new Set(Object.values(ready).filter((photo) => photo.waiting).map((photo) => photo.uri));

  const save = async (all: Record<number, PieceDraft>) => {
    setSaving(true);
    try {
      const list = Object.keys(all).map(Number).sort((a, b) => a - b).map((key) => all[key]);
      await addPieces(list);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(list.length === 1 ? `${list[0].name} added` : `${plural(list.length, 'piece')} added`);
      onDone(list.length);
      if (list.some((draft) => waiting.has(draft.photoUri))) {
        showAlert('Backgrounds are still there', 'The tool that removes them hasn’t finished downloading. When you’re online, open Settings and tap Clean up photos.');
      }
    } catch {
      setSaving(false);
      showAlert('Couldn’t save', 'Your phone may be low on storage. Free up some space and try again.');
    }
  };

  const advance = () => {
    setName('');
    setSeason('All-Season');
    setDetails(false);
    setIndex(index + 1);
  };

  const file = (category: string) => {
    if (!current || saving) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const shade = current.main ? colorName(current.main) : null;
    const auto = shade ? `${shade} ${singular(category)}` : singular(category).replace(/^./, (letter) => letter.toUpperCase());
    const next = { ...drafts, [index]: { photoUri: current.uri, category, season, name: name.trim() || auto } };
    setDrafts(next);
    if (last) return void save(next);
    advance();
  };

  const skip = () => {
    if (!last) return advance();
    if (Object.keys(drafts).length > 0) void save(drafts);
    else onClose();
  };

  return (
    <Animated.View entering={SlideInDown.duration(380).reduceMotion(ReduceMotion.System)} exiting={FadeOut.duration(180).reduceMotion(ReduceMotion.System)} style={[StyleSheet.absoluteFill, styles.root]} accessibilityViewIsModal>
      <Stage color={tones.stage} originY={0.38} />
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <View style={[styles.bar, { paddingTop: insets.top + 6 }]}>
          <IconButton icon="close" label="Close" color={tones.ink} disabled={saving} onPress={leave} style={styles.close} />
          {photos.length > 1 && <Type variant="label" color={tones.ink2}>{index + 1} of {photos.length}</Type>}
          {photos.length > 1 && <Button label="Skip" tone="veil" ink={tones.ink} onPress={skip} style={styles.skip} disabled={saving} />}
        </View>

        <View style={styles.view}>
          {current ? (
            <Animated.View key={index} entering={(index === 0 ? ZoomIn.springify().damping(16) : FadeInRight.duration(320)).reduceMotion(ReduceMotion.System)} exiting={FadeOutLeft.duration(200).reduceMotion(ReduceMotion.System)}>
              <Garment uri={current.uri} shadow={current.cutout ? 'lifted' : 'soft'} style={{ width: width * 0.8, height: height * 0.42 }} />
            </Animated.View>
          ) : (
            <Animated.View key={`wait-${index}`} entering={FadeIn.duration(200).reduceMotion(ReduceMotion.System)} exiting={FadeOut.duration(160).reduceMotion(ReduceMotion.System)} style={styles.center}>
              <Garment uri={photos[index]} style={{ width: width * 0.6, height: height * 0.32, opacity: 0.55 }} />
              <View style={styles.wait}>
                <ActivityIndicator color={tones.ink} />
                <Type variant="label" color={tones.ink}>Lifting it off the background</Type>
              </View>
            </Animated.View>
          )}
        </View>

        <View style={[styles.form, { paddingBottom: Math.max(insets.bottom, 12) + 16 }]}>
          <Type variant="title" color={tones.ink}>{saving ? 'Saving…' : 'What is it?'}</Type>
          <View style={[styles.wrap, (!current || saving) && styles.dim]} pointerEvents={!current || saving ? 'none' : 'auto'}>
            {categories.map((category) => (
              <Chip key={category} role="button" label={category} ink={tones.ink} selected={false} onPress={() => file(category)} />
            ))}
          </View>
          {details ? (
            <Animated.View entering={FadeIn.duration(200).reduceMotion(ReduceMotion.System)} style={styles.details}>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Name (optional)"
                placeholderTextColor={tones.ink2}
                selectionColor={tones.ink}
                cursorColor={tones.ink}
                maxLength={60}
                returnKeyType="done"
                accessibilityLabel="Name"
                style={[styles.input, { color: tones.ink, borderColor: tones.ink }]}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.seasons} style={styles.seasonScroll}>
                {seasons.map((option) => <Chip key={option} label={formatSeason(option)} ink={tones.ink} selected={season === option} onPress={() => setSeason(option)} />)}
              </ScrollView>
            </Animated.View>
          ) : (
            <Type variant="label" color={tones.ink2} accessibilityRole="button" onPress={() => setDetails(true)} style={styles.more}>Add a name or season</Type>
          )}
        </View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 40 },
  flex: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.gutter },
  close: { marginLeft: -12 },
  skip: { minHeight: 40, paddingHorizontal: 18 },
  view: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center' },
  wait: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 20 },
  form: { paddingHorizontal: space.gutter },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  dim: { opacity: 0.4 },
  details: { marginTop: 18, gap: 10 },
  input: { minHeight: 50, borderRadius: 25, borderWidth: 1.5, paddingHorizontal: 20, fontFamily: fonts.medium, fontSize: 16 },
  seasonScroll: { marginHorizontal: -space.gutter },
  seasons: { gap: 8, paddingHorizontal: space.gutter },
  more: { marginTop: 18, paddingVertical: 8, textDecorationLine: 'underline', alignSelf: 'flex-start' },
});
