import { memo, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, useWindowDimensions, View, type AccessibilityActionEvent, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, ReduceMotion, SlideInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import * as Haptics from 'expo-haptics';
import { PIECE_HEIGHT, PIECE_WIDTH } from '../constants';
import { shortDate } from '../lib/dates';
import { itemDisplayName } from '../lib/format';
import { arrange, bounds, leadColor, lookToPlaced, placedToLook, suggestOutfit, unresolvedPieces, type Placed } from '../lib/outfits';
import { roleOf } from '../lib/roles';
import { tonesFrom } from '../lib/tones';
import { useAtelier } from '../store/atelier';
import { fonts, space, useTheme, useThemeMode } from '../theme';
import type { Item, SavedOutfit } from '../types';
import { showAlert } from '../ui/AlertHost';
import { Button, IconButton } from '../ui/Button';
import { covered } from '../ui/covered';
import { Garment } from '../ui/Garment';
import { Press } from '../ui/Press';
import { Sheet, useSheetClose } from '../ui/Sheet';
import { Stage } from '../ui/Stage';
import { showToast } from '../ui/Toast';
import { Type } from '../ui/Type';
import { useBack } from '../ui/useBack';

type Transform = Pick<Placed, 'x' | 'y' | 'scale' | 'rotation'>;
type Props = { look: SavedOutfit | null; onClose: () => void; onSaved: (look: SavedOutfit) => void };

let sequence = 0;
const nextId = () => `board-${++sequence}`;

function fitTo(placed: Placed[], width: number, height: number): Placed[] {
  if (placed.length === 0) return [];
  const box = bounds(placed);
  const fit = Math.min((width * 0.9) / box.width, (height * 0.9) / box.height, 1.6);
  return placed.map((piece) => {
    const cx = (piece.x + PIECE_WIDTH / 2 - box.left - box.width / 2) * fit + width / 2;
    const cy = (piece.y + PIECE_HEIGHT / 2 - box.top - box.height / 2) * fit + height / 2;
    return { ...piece, scale: piece.scale * fit, x: cx - PIECE_WIDTH / 2, y: cy - PIECE_HEIGHT / 2 };
  });
}

const FRAME = { width: 330, height: 596 };
const TOOLS_SPACE = 72;

function settle(piece: Placed, width: number, height: number): Placed {
  const usable = height - TOOLS_SPACE;
  const fit = Math.min(width / FRAME.width, usable / FRAME.height) * 0.96;
  const cx = (piece.x + PIECE_WIDTH / 2 - 165) * fit + width / 2;
  const cy = (piece.y + PIECE_HEIGHT / 2 - FRAME.height / 2) * fit + usable / 2;
  return { ...piece, scale: piece.scale * fit, x: cx - PIECE_WIDTH / 2, y: cy - PIECE_HEIGHT / 2 };
}

export function Board({ look, onClose, onSaved }: Props) {
  const c = useTheme();
  const { isDark } = useThemeMode();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { items, categories, palettes, saveLook } = useAtelier();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [pieces, setPieces] = useState<Placed[] | null>(null);
  const [history, setHistory] = useState<Placed[][]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [naming, setNaming] = useState(false);

  const board = useMemo(() => pieces ?? [], [pieces]);
  const tones = tonesFrom(leadColor(board, palettes), isDark);
  const active = board.find((piece) => piece.id === selected) ?? null;

  const toBoard = (placed: Placed[], area: { width: number; height: number }): Placed[] =>
    fitTo(placed, area.width, area.height - TOOLS_SPACE).map((piece) => ({ ...piece, id: nextId() }));

  const change = (update: (current: Placed[]) => Placed[]) => {
    setHistory((past) => [...past.slice(-30), board]);
    setPieces(update(board));
  };

  const onLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    const area = { width: nativeEvent.layout.width, height: nativeEvent.layout.height };
    setSize(area);
    if (pieces === null) setPieces(look ? toBoard(lookToPlaced(look, items), area) : []);
  };

  const undo = () => {
    const previous = history.at(-1);
    if (!previous) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setHistory((past) => past.slice(0, -1));
    setPieces(previous.map((piece) => ({ ...piece, id: nextId() })));
    setSelected(null);
  };

  const leave = () => {
    if (history.length === 0) return onClose();
    showAlert('Leave without saving?', 'Your changes to this look will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: onClose },
    ]);
  };
  useBack(leave);

  const add = (item: Item) => {
    void Haptics.selectionAsync();
    const id = nextId();
    const same = board.flatMap((piece) => items.find((other) => other.id === piece.itemId) ?? []).filter((other) => roleOf(other.category) === roleOf(item.category));
    const spot = settle(arrange([...same, item]).at(-1)!, size.width, size.height);
    change((current) => [...current, { ...spot, id }]);
    setSelected(id);
  };

  const shuffle = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    change(() => arrange(suggestOutfit(items)).map((piece) => ({ ...settle(piece, size.width, size.height), id: nextId() })));
    setSelected(null);
  };

  const move = (id: string, transform: Transform) => {
    const piece = board.find((candidate) => candidate.id === id);
    if (!piece || (['x', 'y', 'scale', 'rotation'] as const).every((key) => piece[key] === transform[key])) return;
    change((current) => current.map((other) => (other.id === id ? { ...other, ...transform } : other)));
  };

  const restack = (id: string, front: boolean) => {
    void Haptics.selectionAsync();
    change((current) => {
      const piece = current.find((candidate) => candidate.id === id);
      const rest = current.filter((candidate) => candidate.id !== id);
      return piece ? (front ? [...rest, piece] : [piece, ...rest]) : current;
    });
  };

  const remove = (id: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    change((current) => current.filter((piece) => piece.id !== id));
    setSelected(null);
  };

  const save = (name: string) => {
    const saved = [...(look ? unresolvedPieces(look, items) : []), ...placedToLook(board)];
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSaved(saveLook({ id: look?.id, name, pieces: saved }));
    showToast(look ? 'Look updated' : 'Saved to Looks');
  };

  const tray = items.filter((item) => !category || item.category === category);

  return (
    <Animated.View entering={SlideInDown.duration(380).reduceMotion(ReduceMotion.System)} exiting={FadeOut.duration(180).reduceMotion(ReduceMotion.System)} style={[StyleSheet.absoluteFill, styles.root, { backgroundColor: c.bg }]} accessibilityViewIsModal>
      <View style={styles.flex} {...covered(naming)}>
        <View style={styles.flex}>
          <Stage color={tones.stage} originY={0.5} />
          <View style={[styles.bar, { paddingTop: insets.top + 6 }]}>
            <IconButton icon="close" label="Close board" color={tones.ink} onPress={leave} style={styles.first} />
            <View style={styles.flex} />
            <IconButton icon="undo" label="Undo" color={tones.ink} disabled={history.length === 0} onPress={undo} />
            <IconButton icon="shuffle" label="Suggest an outfit" color={tones.ink} onPress={shuffle} />
            <Button label="Save" ink={tones.ink} disabled={board.length === 0} onPress={() => setNaming(true)} style={styles.save} />
          </View>

          <GestureDetector gesture={Gesture.Tap().onEnd(() => scheduleOnRN(setSelected, null))}>
            <View style={styles.flex} onLayout={onLayout}>
              {pieces !== null && board.length === 0 && (
                <Animated.View entering={FadeIn.reduceMotion(ReduceMotion.System)} style={styles.hint} pointerEvents="none">
                  <Type variant="title" center color={tones.ink}>Tap a piece to lay it out</Type>
                  <Type center color={tones.ink2} style={styles.hintText}>Drag to move it. Pinch to resize. Twist with two fingers to turn it.</Type>
                </Animated.View>
              )}
              {board.map((piece) => (
                <Draggable key={piece.id} piece={piece} selected={piece.id === selected} ink={tones.ink} onSelect={setSelected} onMove={move} />
              ))}
            </View>
          </GestureDetector>

          {active && (
            <Animated.View entering={FadeIn.duration(160).reduceMotion(ReduceMotion.System)} exiting={FadeOut.duration(120).reduceMotion(ReduceMotion.System)} style={[styles.tools, { backgroundColor: c.bar }]}>
              <IconButton icon="front" label="Bring to front" color={c.barActive} onPress={() => restack(active.id, true)} />
              <IconButton icon="back" label="Send to back" color={c.barActive} onPress={() => restack(active.id, false)} />
              <IconButton icon="trash" label={`Take ${active.name} off the board`} color={c.barActive} onPress={() => remove(active.id)} />
            </Animated.View>
          )}
        </View>

        <View style={{ paddingBottom: Math.max(insets.bottom, 8) }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
            {[null, ...categories.filter((name) => items.some((item) => item.category === name))].map((name) => (
              <Press key={name ?? 'all'} accessibilityRole="tab" accessibilityLabel={name ?? 'All'} accessibilityState={{ selected: name === category }} onPress={() => setCategory(name)} style={styles.tab}>
                <Type variant="label" color={name === category ? c.ink : c.ink2}>{name ?? 'All'}</Type>
              </Press>
            ))}
          </ScrollView>
          <Animated.FlatList
            horizontal
            data={tray}
            keyExtractor={(item) => item.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tray}
            initialNumToRender={6}
            renderItem={({ item }) => (
              <Press accessibilityLabel={`Add ${itemDisplayName(item)}`} onPress={() => add(item)} style={[styles.trayTile, { width: width * 0.235, backgroundColor: tonesFrom(palettes[item.image]?.main, isDark).tile }]}>
                <Garment uri={item.image} style={styles.trayImage} />
              </Press>
            )}
          />
        </View>
      </View>

      {naming && <NameSheet initial={look?.name ?? ''} title={look ? 'Save changes' : 'Name this look'} onClose={() => setNaming(false)} onSave={save} />}
    </Animated.View>
  );
}

type DraggableProps = {
  piece: Placed;
  selected: boolean;
  ink: string;
  onSelect: (id: string) => void;
  onMove: (id: string, transform: Transform) => void;
};

const STEPS: Record<string, (piece: Placed) => Partial<Transform>> = {
  up: (piece) => ({ y: piece.y - 24 }),
  down: (piece) => ({ y: piece.y + 24 }),
  left: (piece) => ({ x: piece.x - 24 }),
  right: (piece) => ({ x: piece.x + 24 }),
  larger: (piece) => ({ scale: Math.min(4, piece.scale * 1.15) }),
  smaller: (piece) => ({ scale: Math.max(0.35, piece.scale / 1.15) }),
  turn: (piece) => ({ rotation: piece.rotation + 15 }),
};

const ACTIONS = [
  { name: 'activate', label: 'Select' },
  { name: 'up', label: 'Move up' },
  { name: 'down', label: 'Move down' },
  { name: 'left', label: 'Move left' },
  { name: 'right', label: 'Move right' },
  { name: 'larger', label: 'Make larger' },
  { name: 'smaller', label: 'Make smaller' },
  { name: 'turn', label: 'Turn' },
];

const Draggable = memo(function Draggable({ piece, selected, ink, onSelect, onMove }: DraggableProps) {
  const x = useSharedValue(piece.x);
  const y = useSharedValue(piece.y);
  const scale = useSharedValue(piece.scale);
  const rotation = useSharedValue(piece.rotation);
  const startScale = useSharedValue(piece.scale);
  const startRotation = useSharedValue(piece.rotation);
  const held = useSharedValue(0);
  const moving = useSharedValue(0);

  useEffect(() => {
    x.set(piece.x);
    y.set(piece.y);
    scale.set(piece.scale);
    rotation.set(piece.rotation);
  }, [piece.x, piece.y, piece.scale, piece.rotation, x, y, scale, rotation]);

  const act = ({ nativeEvent }: AccessibilityActionEvent) => {
    onSelect(piece.id);
    const step = STEPS[nativeEvent.actionName];
    if (step) onMove(piece.id, { x: piece.x, y: piece.y, scale: piece.scale, rotation: piece.rotation, ...step(piece) });
  };

  const begin = () => {
    'worklet';
    moving.set(moving.get() + 1);
  };
  const commit = () => {
    'worklet';
    moving.set(Math.max(0, moving.get() - 1));
    if (moving.get() > 0) return;
    scheduleOnRN(onMove, piece.id, { x: x.get(), y: y.get(), scale: scale.get(), rotation: rotation.get() });
  };

  const pan = Gesture.Pan()
    .minDistance(3)
    .onStart(() => {
      begin();
      held.set(withSpring(1, { damping: 18, stiffness: 300 }));
      scheduleOnRN(onSelect, piece.id);
    })
    .onChange(({ changeX, changeY }) => {
      x.set(x.get() + changeX);
      y.set(y.get() + changeY);
    })
    .onEnd(commit)
    .onFinalize(() => held.set(withSpring(0, { damping: 18, stiffness: 300 })));
  const pinch = Gesture.Pinch()
    .onStart(() => {
      begin();
      startScale.set(scale.get());
    })
    .onUpdate(({ scale: factor }) => scale.set(Math.min(4, Math.max(0.35, startScale.get() * factor))))
    .onEnd(commit);
  const twist = Gesture.Rotation()
    .onStart(() => {
      begin();
      startRotation.set(rotation.get());
    })
    .onUpdate(({ rotation: radians }) => {
      const next = startRotation.get() + (radians * 180) / Math.PI;
      rotation.set(Math.abs(next) < 3.5 ? 0 : next);
    })
    .onEnd(commit);
  const tap = Gesture.Tap().onEnd(() => scheduleOnRN(onSelect, piece.id));

  const motion = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: y.get() },
      { rotate: `${rotation.get()}deg` },
      { scale: scale.get() * (1 + held.get() * 0.03) },
    ],
  }));
  const ring = useAnimatedStyle(() => ({ borderWidth: 1.5 / scale.get() }));

  return (
    <GestureDetector gesture={Gesture.Exclusive(Gesture.Simultaneous(pan, pinch, twist), tap)}>
      <Animated.View accessible accessibilityLabel={piece.name} accessibilityRole="imagebutton" accessibilityState={{ selected }} accessibilityActions={ACTIONS} onAccessibilityAction={act} style={[styles.piece, motion]}>
        <Garment uri={piece.image} shadow="soft" style={StyleSheet.absoluteFill} />
        {selected && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderColor: ink }, ring]} />}
      </Animated.View>
    </GestureDetector>
  );
});

export function NameSheet({ initial, title, onClose, onSave }: { initial: string; title: string; onClose: () => void; onSave: (name: string) => void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <NameForm initial={initial} onSave={onSave} />
    </Sheet>
  );
}

function NameForm({ initial, onSave }: { initial: string; onSave: (name: string) => void }) {
  const c = useTheme();
  const close = useSheetClose();
  const [name, setName] = useState(initial);
  const fallback = `Look, ${shortDate(new Date())}`;
  const submit = () => close(() => onSave(name.trim() || fallback));
  return (
    <>
      <TextInput
        autoFocus
        value={name}
        onChangeText={setName}
        onSubmitEditing={submit}
        placeholder={fallback}
        placeholderTextColor={c.ink2}
        selectionColor={c.ink}
        cursorColor={c.ink}
        maxLength={48}
        returnKeyType="done"
        accessibilityLabel="Look name"
        style={[styles.input, { backgroundColor: c.surface, color: c.ink }]}
      />
      <Button label="Save look" onPress={submit} style={styles.submit} />
    </>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 30 },
  flex: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.gutter, zIndex: 3 },
  first: { marginLeft: -12 },
  save: { minHeight: 44, paddingHorizontal: 20, marginLeft: 6 },
  hint: { position: 'absolute', left: 40, right: 40, top: '34%' },
  hintText: { marginTop: 8 },
  piece: { position: 'absolute', width: PIECE_WIDTH, height: PIECE_HEIGHT },
  tools: { position: 'absolute', bottom: 14, alignSelf: 'center', flexDirection: 'row', borderRadius: 28, padding: 4 },
  tabs: { paddingHorizontal: space.gutter, gap: 20, paddingTop: 4 },
  tab: { minHeight: 46, justifyContent: 'center' },
  tray: { gap: 2 },
  trayTile: { aspectRatio: 0.8, alignItems: 'center', justifyContent: 'center' },
  trayImage: { width: '80%', height: '84%' },
  input: { minHeight: 54, borderRadius: 27, paddingHorizontal: 22, fontFamily: fonts.medium, fontSize: 16 },
  submit: { marginTop: 10 },
});
