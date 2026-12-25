import { useCallback, useEffect, useState } from 'react';
import { BackHandler, StatusBar, StyleSheet, View } from 'react-native';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { warmUpCutout } from './src/lib/files';
import { choosePhotos, takePhoto } from './src/lib/images';
import { AddPieces } from './src/overlays/AddPieces';
import { Board } from './src/overlays/Board';
import { LogDay } from './src/overlays/LogDay';
import { LookDetail } from './src/overlays/LookDetail';
import { PieceDetail, type Rect } from './src/overlays/PieceDetail';
import { Settings } from './src/overlays/Settings';
import { ClosetFilters, ClosetScreen, FRESH_VIEW, type ClosetView } from './src/screens/ClosetScreen';
import { DiaryScreen } from './src/screens/DiaryScreen';
import { LooksScreen } from './src/screens/LooksScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { AtelierProvider, useAtelier } from './src/store/atelier';
import { fontAssets, ThemeProvider, useTheme, useThemeMode } from './src/theme';
import type { AppTab, Item, SavedOutfit } from './src/types';
import { AlertHost, showAlert } from './src/ui/AlertHost';
import { Button } from './src/ui/Button';
import { covered } from './src/ui/covered';
import { Sheet, useSheetClose } from './src/ui/Sheet';
import { TabBar } from './src/ui/TabBar';
import { dismissToast, showToast, ToastHost } from './src/ui/Toast';

SplashScreen.preventAutoHideAsync().catch(() => {});

type Source = 'camera' | 'library';

function Shell() {
  const c = useTheme();
  const { isDark } = useThemeMode();
  const { items, looks, saveFailed, takeOut, putBack, discardPhotos } = useAtelier();
  const [tab, setTab] = useState<AppTab>('today');
  const [piece, setPiece] = useState<{ id: string; from: Rect | null } | null>(null);
  const [lookId, setLookId] = useState<string | null>(null);
  const [board, setBoard] = useState<{ look: SavedOutfit | null } | null>(null);
  const [photos, setPhotos] = useState<string[] | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [settings, setSettings] = useState(false);
  const [logging, setLogging] = useState<string | null>(null);
  const [seed, setSeed] = useState<{ item: Item; token: number } | null>(null);
  const [closet, setCloset] = useState<ClosetView>(FRESH_VIEW);
  const [sorting, setSorting] = useState(false);

  useEffect(() => {
    warmUpCutout();
  }, []);

  const go = useCallback((next: AppTab) => {
    setSeed(null);
    setCloset((current) => ({ ...current, query: null }));
    setTab(next);
  }, []);

  useEffect(() => {
    if (tab === 'today') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      go('today');
      return true;
    });
    return () => subscription.remove();
  }, [tab, go]);

  useEffect(() => {
    if (saveFailed) showAlert('Changes aren’t being saved', 'Atelier can’t reach this phone’s storage right now. Free up some space, then reopen the app.');
  }, [saveFailed]);

  const openPiece = items.find((item) => item.id === piece?.id) ?? null;
  const openLook = looks.find((look) => look.id === lookId) ?? null;

  const collect = useCallback(async (source: Source) => {
    try {
      const picked = source === 'camera' ? await takePhoto() : await choosePhotos();
      if (picked.length > 0) setPhotos(picked);
    } catch {
      showAlert('Couldn’t open your photos', 'Try again in a moment.');
    }
  }, []);

  const viewCloset = useCallback((change: Partial<ClosetView>) => setCloset((current) => ({ ...current, ...change })), []);
  const showPiece = useCallback((item: Item, from: Rect | null = null) => setPiece({ id: item.id, from }), []);
  const add = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setChoosing(true);
  }, []);

  const removePiece = (item: Item) => {
    const index = items.findIndex((candidate) => candidate.id === item.id);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPiece(null);
    dismissToast();
    takeOut(item.id);
    showToast('Removed from your closet', {
      action: { label: 'Undo', onPress: () => putBack(item, index) },
      onExpire: () => discardPhotos([item.image, item.original]),
    });
  };

  const overlaid = Boolean(openLook || openPiece || logging || board || photos || settings || choosing || sorting);

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.flex} {...covered(overlaid)}>
        <Animated.View key={tab} entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)} style={styles.flex}>
          {tab === 'today' && <TodayScreen seed={seed} onOpenPiece={showPiece} onOpenSettings={() => setSettings(true)} onOpenDiary={() => go('diary')} onAdd={add} onPhotos={collect} />}
          {tab === 'closet' && <ClosetScreen view={closet} onView={viewCloset} onOpenPiece={showPiece} onSort={() => setSorting(true)} onAdd={add} />}
          {tab === 'looks' && <LooksScreen onOpen={(look) => setLookId(look.id)} onCreate={() => setBoard({ look: null })} onAdd={add} />}
          {tab === 'diary' && <DiaryScreen onOpenPiece={showPiece} onLog={setLogging} onAdd={add} />}
        </Animated.View>
        <TabBar active={tab} onChange={go} onAdd={add} />
      </View>

      {openLook && <LookDetail key={openLook.id} look={openLook} hidden={Boolean(openPiece || board)} onClose={() => setLookId(null)} onEdit={() => setBoard({ look: openLook })} onOpenPiece={showPiece} />}
      {openPiece && (
        <PieceDetail
          key={openPiece.id}
          item={openPiece}
          from={piece?.from ?? null}
          onClose={() => setPiece(null)}
          onOpenPiece={showPiece}
          onOpenLook={(look) => { setPiece(null); setLookId(look.id); }}
          onStyle={(item) => { setPiece(null); setLookId(null); setSeed({ item, token: Date.now() }); setTab('today'); }}
          onRemove={removePiece}
        />
      )}
      {logging && <LogDay day={logging} onClose={() => setLogging(null)} />}
      {board && <Board look={board.look} onClose={() => setBoard(null)} onSaved={(look) => { setBoard(null); setLookId(look.id); }} />}
      {photos && <AddPieces photos={photos} onClose={() => setPhotos(null)} onDone={() => { setPhotos(null); setCloset({ ...FRESH_VIEW, columns: closet.columns }); go('closet'); }} />}
      {sorting && <ClosetFilters view={closet} onView={viewCloset} onClose={() => setSorting(false)} />}
      {settings && <Settings onClose={() => setSettings(false)} />}
      {choosing && (
        <Sheet title="Add pieces" onClose={() => setChoosing(false)}>
          <Sources onPick={collect} />
        </Sheet>
      )}
      <ToastHost raised={tab === 'today'} />
      <AlertHost />
    </View>
  );
}

function Sources({ onPick }: { onPick: (source: Source) => void }) {
  const close = useSheetClose();
  return (
    <View style={styles.sources}>
      <Button label="Take a photo" icon="camera" onPress={() => close(() => onPick('camera'))} />
      <Button label="Choose from your photos" icon="photos" tone="soft" onPress={() => close(() => onPick('library'))} />
    </View>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const ready = fontsLoaded || Boolean(fontError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;
  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AtelierProvider>
            <Shell />
          </AtelierProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  sources: { gap: 8 },
});
