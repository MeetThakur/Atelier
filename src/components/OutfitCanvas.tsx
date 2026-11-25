import React, { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type DimensionValue,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import type { Item, SavedOutfit } from '../types';
import { loadOutfits, saveOutfits } from '../lib/storage';
import { useEntranceMotion } from '../hooks/useMotion';
import { useMatchedBackdrop } from '../hooks/useMatchedBackdrop';
import { ScreenTitle } from './ScreenTitle';
import { BrutalButton, DialogCard } from './Brutal';
import { useTheme, useThemeMode, brutal, fonts, shapes, type Palette } from '../theme';
import type { CanvasBackdrop, CanvasPieceData } from './studio/canvasTypes';
import {
  BACKDROPS,
  formatToday,
  generateSmartOutfit,
  nextInstanceId,
  randomRange,
  resolvePieceImage,
} from './studio/canvasUtils';
import { DraggablePiece } from './studio/DraggablePiece';
import { BackdropSelector } from './studio/BackdropSelector';
import { SavedLooksModal } from './studio/SavedLooksModal';
import { PieceDrawer } from './studio/PieceDrawer';
import { showAlert } from './AlertHost';

const gridLines: DimensionValue[] = ['12.5%', '25%', '37.5%', '50%', '62.5%', '75%', '87.5%'];

function useConst<T>(factory: () => T): T {
  const [value] = useState(factory);
  return value;
}

type Props = {
  items: Item[];
  canvasPieces: CanvasPieceData[];
  motionEnabled: boolean;
  setCanvasPieces: Dispatch<SetStateAction<CanvasPieceData[]>>;
  backdrop: CanvasBackdrop;
  onBackdropChange: (backdrop: CanvasBackdrop) => void;
  onAddToArchive: () => void;
};

type CanvasUndo =
  | { kind: 'remove'; piece: CanvasPieceData }
  | { kind: 'shuffle' | 'clear'; pieces: CanvasPieceData[]; selectedId: string | null };

const UNDO_TEXT = { remove: 'Piece removed', shuffle: 'Look shuffled', clear: 'Canvas cleared' };

export function OutfitCanvas({ items, canvasPieces, motionEnabled, setCanvasPieces, backdrop, onBackdropChange, onAddToArchive }: Props) {
  const c = useTheme();
  const { isDark } = useThemeMode();
  const styles = makeStyles(c);

  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [savedOutfits, setSavedOutfits] = useState<SavedOutfit[]>([]);
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [showSavePrompt, setShowSavePrompt] = useState(false);
  const [showBackdropModal, setShowBackdropModal] = useState(false);
  const [outfitName, setOutfitName] = useState('');
  const [undo, setUndo] = useState<CanvasUndo | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportedImageUri, setExportedImageUri] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);

  const canvasRef = useRef<View>(null);
  const boardSize = useRef({ width: 0, height: 0 });
  const nextZIndex = useRef(Math.max(10, ...canvasPieces.map((piece) => piece.zIndex)));
  const undoTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Global 2-finger pinch tracker for the entire canvas board
  const canvasPinchDistRef = useRef<number | null>(null);
  const canvasPinchStartScaleRef = useRef<number>(1);

  // Load saved outfits from storage
  useEffect(() => {
    loadOutfits()
      .then(setSavedOutfits)
      .catch(() => {});
  }, []);

  useEffect(() => () => {
    if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current);
  }, []);

  const discardBoardUndo = useCallback(() => {
    setUndo((pending) => pending?.kind === 'remove' ? pending : null);
  }, []);

  const handleUpdatePosition = (instanceId: string, x: number, y: number) => {
    discardBoardUndo();
    setCanvasPieces((prev) =>
      prev.map((p) => (p.instanceId === instanceId ? { ...p, x, y } : p))
    );
  };

  const handleUpdateScale = useCallback((instanceId: string, scale: number) => {
    discardBoardUndo();
    setCanvasPieces((prev) =>
      prev.map((p) => (p.instanceId === instanceId ? { ...p, scale } : p))
    );
  }, [discardBoardUndo, setCanvasPieces]);

  const handleBringToFront = (instanceId: string) => {
    discardBoardUndo();
    const newZ = ++nextZIndex.current;
    setCanvasPieces((prev) =>
      prev.map((p) => (p.instanceId === instanceId ? { ...p, zIndex: newZ } : p))
    );
  };

  const handleSendToBack = (instanceId: string) => {
    discardBoardUndo();
    const minZ = Math.min(...canvasPieces.map((p) => p.zIndex), 1);
    const newZ = Math.max(0, minZ - 1);
    setCanvasPieces((prev) =>
      prev.map((p) => (p.instanceId === instanceId ? { ...p, zIndex: newZ } : p))
    );
  };

  const offerUndo = (action: CanvasUndo) => {
    if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current);
    setUndo(action);
    undoTimeoutRef.current = action.kind === 'remove'
      ? setTimeout(() => setUndo(null), 5000)
      : null;
  };

  const handleRemovePiece = (instanceId: string) => {
    const piece = canvasPieces.find((candidate) => candidate.instanceId === instanceId);
    if (!piece) return;
    offerUndo({ kind: 'remove', piece });
    setCanvasPieces((prev) => prev.filter((candidate) => candidate.instanceId !== instanceId));
    if (selectedInstanceId === instanceId) setSelectedInstanceId(null);
  };

  const handleUndo = () => {
    if (!undo) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (undo.kind === 'remove') {
      setCanvasPieces((prev) => [...prev, undo.piece]);
      setSelectedInstanceId(undo.piece.instanceId);
    } else {
      setCanvasPieces(undo.pieces);
      setSelectedInstanceId(undo.selectedId);
    }
    setUndo(null);
    if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current);
  };

  const handleAddPiece = (item: Item) => {
    discardBoardUndo();
    const newZ = ++nextZIndex.current;
    const { width: canvasWidth, height: canvasHeight } = boardSize.current;
    const randomX = Math.max(20, Math.min(canvasWidth - 165, canvasWidth / 2 - 70 + randomRange(-40, 40)));
    const randomY = Math.max(20, Math.min(canvasHeight - 200, canvasHeight / 2 - 90 + randomRange(-40, 40)));

    const newPiece: CanvasPieceData = {
      instanceId: nextInstanceId(),
      item,
      scale: 1,
      zIndex: newZ,
      x: randomX,
      y: randomY,
    };

    setCanvasPieces((prev) => [...prev, newPiece]);
    setSelectedInstanceId(newPiece.instanceId);
  };

  const handleShuffle = () => {
    if (items.length === 0) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const { width, height } = boardSize.current;
    const newPieces = generateSmartOutfit(items, width, height);
    offerUndo({ kind: 'shuffle', pieces: canvasPieces, selectedId: selectedInstanceId });
    setCanvasPieces(newPieces);
    setSelectedInstanceId(null);
    nextZIndex.current = Math.max(nextZIndex.current, newPieces.length + 5);
  };

  const handleClear = () => {
    if (canvasPieces.length === 0) return;
    showAlert(
      'Clear the board?',
      'Every piece comes off. You can undo right after.',
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Clear board',
          style: 'destructive',
          onPress: () => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            offerUndo({ kind: 'clear', pieces: canvasPieces, selectedId: selectedInstanceId });
            setCanvasPieces([]);
            setSelectedInstanceId(null);
          },
        },
      ]
    );
  };

  const handleSaveLookConfirm = () => {
    if (canvasPieces.length === 0) return;
    const finalName = outfitName.trim() || `Look ${formatToday()}`;
    const newOutfit: SavedOutfit = {
      id: `outfit-${Date.now()}`,
      name: finalName,
      createdAt: formatToday(),
      pieces: canvasPieces.map((p) => ({
        itemId: p.item.id,
        image: p.item.image,
        name: p.item.name,
        category: p.item.category,
        x: p.x,
        y: p.y,
        scale: p.scale,
      })),
    };

    const updated = [newOutfit, ...savedOutfits];
    setSavedOutfits(updated);
    void saveOutfits(updated);
    setShowSavePrompt(false);
    setOutfitName('');
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleLoadOutfit = (outfit: SavedOutfit) => {
    const loadedPieces = outfit.pieces.flatMap<CanvasPieceData>((piece, index) => {
      const image = resolvePieceImage(piece, items);
      if (!image) return [];

      const liveItem = items.find((item) => item.id === piece.itemId);
      return [{
        instanceId: nextInstanceId('loaded'),
        item: { id: piece.itemId, name: piece.name, category: piece.category, ...liveItem, image },
        scale: piece.scale ?? 1,
        zIndex: index + 1,
        x: piece.x ?? 50,
        y: piece.y ?? 50,
      }];
    });
    if (loadedPieces.length === 0) return;

    if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current);
    setUndo(null);
    setCanvasPieces(loadedPieces);
    setSelectedInstanceId(null);
    setShowSavedModal(false);
    nextZIndex.current = outfit.pieces.length + 5;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleDeleteSavedOutfit = (id: string) => {
    const updated = savedOutfits.filter((o) => o.id !== id);
    setSavedOutfits(updated);
    void saveOutfits(updated);
  };

  const handleExport = async () => {
    if (!canvasRef.current || canvasPieces.length === 0) return;
    try {
      setSelectedInstanceId(null);
      setIsExporting(true);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      await new Promise((res) => setTimeout(res, 200));

      const uri = await captureRef(canvasRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });

      setExportedImageUri(uri);
      setShowExportModal(true);
    } catch {
      showAlert('Export Failed', 'Could not render lookbook flatlay. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleNativeShare = async () => {
    if (!exportedImageUri) return;
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(exportedImageUri, {
        mimeType: 'image/png',
        dialogTitle: 'Share Atelier Lookbook',
      });
    }
  };

  const boardStateRef = useRef({ canvasPieces, selectedInstanceId, handleUpdateScale });
  useEffect(() => {
    boardStateRef.current = { canvasPieces, selectedInstanceId, handleUpdateScale };
  }, [canvasPieces, selectedInstanceId, handleUpdateScale]);

  // Canvas board multi-touch pan responder for whole-board 2-finger pinch
  const canvasBoardResponder = useConst(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (evt) => {
        const touches = evt.nativeEvent.touches;
        return Boolean(touches && touches.length >= 2 && boardStateRef.current.selectedInstanceId !== null);
      },
      onPanResponderGrant: (evt) => {
        const touches = evt.nativeEvent.touches;
        const currentSelected = boardStateRef.current.selectedInstanceId;
        if (touches && touches.length >= 2 && currentSelected) {
          const dist = Math.hypot(
            touches[0].pageX - touches[1].pageX,
            touches[0].pageY - touches[1].pageY
          );
          canvasPinchDistRef.current = Math.max(dist, 1);
          const sel = boardStateRef.current.canvasPieces.find((p) => p.instanceId === currentSelected);
          canvasPinchStartScaleRef.current = sel ? sel.scale : 1;
        }
      },
      onPanResponderMove: (evt) => {
        const touches = evt.nativeEvent.touches;
        const currentSelected = boardStateRef.current.selectedInstanceId;
        if (touches && touches.length >= 2 && currentSelected && canvasPinchDistRef.current) {
          const dist = Math.hypot(
            touches[0].pageX - touches[1].pageX,
            touches[0].pageY - touches[1].pageY
          );
          const factor = dist / canvasPinchDistRef.current;
          const newScale = Math.min(Math.max(canvasPinchStartScaleRef.current * factor, 0.4), 3.0);
          boardStateRef.current.handleUpdateScale(currentSelected, newScale);
        }
      },
      onPanResponderRelease: () => {
        canvasPinchDistRef.current = null;
      },
    })
  );

  const activeBackdrop = BACKDROPS.find((b) => b.id === backdrop) || BACKDROPS[0];
  const matchedBg = useMatchedBackdrop(canvasPieces, isDark, backdrop === 'match');
  const activeBackdropBg = backdrop === 'match' ? matchedBg : isDark ? activeBackdrop.bgDark : activeBackdrop.bgLight;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <ScreenTitle
          compact
          title="Style it"
          sticker={canvasPieces.length > 0 ? `${canvasPieces.length} on board` : undefined}
          stickerTone="lime"
          trailing={(
            <BrutalButton
              label="Lookbook"
              icon="bookmark"
              tone="pink"
              size="compact"
              onPress={() => {
                void Haptics.selectionAsync();
                setShowSavedModal(true);
              }}
            />
          )}
        />
      </View>

      <View style={styles.toolbar}>
        <StudioTool label="Backdrop" icon="contrast" onPress={() => {
          void Haptics.selectionAsync();
          setShowBackdropModal(true);
        }} />
        <StudioTool label="Shuffle" icon="shuffle" onPress={handleShuffle} disabled={items.length === 0} />
        {canvasPieces.length > 0 && (
          <>
            <StudioTool label="Clear" icon="trash" onPress={handleClear} />
            <StudioTool label="Save" icon="bookmark" onPress={() => {
              void Haptics.selectionAsync();
              setShowSavePrompt(true);
            }} />
            <StudioTool label="Share" icon="share" onPress={handleExport} busy={isExporting} />
          </>
        )}
      </View>

      <View style={styles.boardWrap}>
      <View pointerEvents="none" style={styles.boardShadow} />
      <View
        ref={canvasRef}
        collapsable={false}
        onLayout={({ nativeEvent }) => {
          const { width, height } = nativeEvent.layout;
          boardSize.current = { width, height };
        }}
        style={[styles.canvasBoard, { backgroundColor: activeBackdropBg }]}
        {...canvasBoardResponder.panHandlers}
      >
        {backdrop === 'grid' && (
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {gridLines.map((position) => (
              <React.Fragment key={String(position)}>
                <View style={[styles.gridVertical, { left: position }]} />
                <View style={[styles.gridHorizontal, { top: position }]} />
              </React.Fragment>
            ))}
          </View>
        )}

        <Pressable
          accessibilityLabel="Canvas surface"
          style={StyleSheet.absoluteFill}
          onPress={() => setSelectedInstanceId(null)}
        />
        {canvasPieces.length === 0 ? (
          <View style={styles.emptyCanvasNotice}>
            <View style={styles.emptyFrame}>
              <Text style={styles.emptyCanvasTitle}>Build a look</Text>
              <Text style={styles.emptyCanvasSubtitle}>
                {items.length > 0 ? 'Tap a piece below to place it on the board.' : 'Add a wardrobe piece to start styling.'}
              </Text>
              {items.length === 0 && (
                <Pressable
                  accessibilityRole="button"
                  onPress={onAddToArchive}
                  style={({ pressed }) => [styles.lookbookButton, pressed && styles.pressed]}
                >
                  <Text style={styles.lookbookLabel}>Add a piece</Text>
                  <Ionicons name="arrow-forward" size={16} color="#111111" />
                </Pressable>
              )}
            </View>
          </View>
        ) : (
          canvasPieces.map((piece) => (
            <DraggablePiece
              key={piece.instanceId}
              data={piece}
              isSelected={!isExporting && selectedInstanceId === piece.instanceId}
              onSelect={() => setSelectedInstanceId(piece.instanceId)}
              onRemove={() => handleRemovePiece(piece.instanceId)}
              onBringToFront={() => handleBringToFront(piece.instanceId)}
              onSendToBack={() => handleSendToBack(piece.instanceId)}
              onUpdateScale={(newScale) => handleUpdateScale(piece.instanceId, newScale)}
              onMoveEnd={(x, y) => handleUpdatePosition(piece.instanceId, x, y)}
              palette={c}
            />
          ))
        )}

        {!isExporting && undo && (
          <StudioUndoBanner
            key={undo.kind}
            message={UNDO_TEXT[undo.kind]}
            motionEnabled={motionEnabled}
            onUndo={handleUndo}
          />
        )}
      </View>
      </View>

      {/* Wardrobe Tray / Drawer */}
      <PieceDrawer items={items} onAddPiece={handleAddPiece} />

      {/* Backdrop Selector Modal */}
      <BackdropSelector
        visible={showBackdropModal}
        selectedBackdrop={backdrop}
        matchColor={matchedBg}
        onSelect={onBackdropChange}
        onClose={() => setShowBackdropModal(false)}
      />

      {/* Saved Looks Modal */}
      <SavedLooksModal
        visible={showSavedModal}
        savedOutfits={savedOutfits}
        items={items}
        onClose={() => setShowSavedModal(false)}
        onLoadOutfit={handleLoadOutfit}
        onDeleteOutfit={handleDeleteSavedOutfit}
      />

      {/* Save Look Prompt Modal */}
      <Modal
        visible={showSavePrompt}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSavePrompt(false)}
      >
        <View style={styles.modalBackdrop}>
          <DialogCard title="Save look" message="Name this outfit." onClose={() => setShowSavePrompt(false)}>
            <TextInput
              value={outfitName}
              onChangeText={setOutfitName}
              placeholder="e.g. Sunday layers"
              placeholderTextColor={c.onSurfaceVariant}
              style={styles.promptInput}
              autoFocus
            />
            <View style={styles.promptActions}>
              <BrutalButton label="Cancel" tone="paper" size="compact" style={styles.flexOne} onPress={() => setShowSavePrompt(false)} />
              <BrutalButton label="Save look" icon="bookmark" size="compact" style={styles.flexOne} onPress={handleSaveLookConfirm} />
            </View>
          </DialogCard>
        </View>
      </Modal>

      {/* Lookbook Export & Share Modal */}
      <Modal
        visible={showExportModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowExportModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <DialogCard title="Outfit preview" onClose={() => setShowExportModal(false)}>
            {exportedImageUri && (
              <View style={styles.exportPreviewWrap}>
                <Image source={{ uri: exportedImageUri }} style={styles.exportPreviewImg} resizeMode="contain" />
              </View>
            )}
            <View style={styles.promptActions}>
              <BrutalButton label="Done" tone="paper" size="compact" style={styles.flexOne} onPress={() => setShowExportModal(false)} />
              <BrutalButton label="Share look" icon="share-social" tone="pink" size="compact" style={styles.flexOne} onPress={handleNativeShare} />
            </View>
          </DialogCard>
        </View>
      </Modal>
    </View>
  );
}

function StudioUndoBanner({ message, motionEnabled, onUndo }: {
  message: string;
  motionEnabled: boolean;
  onUndo: () => void;
}) {
  const c = useTheme();
  const styles = makeStyles(c);
  const entrance = useEntranceMotion(motionEnabled, 8);

  return (
    <Animated.View style={[styles.undoBanner, entrance]}>
      <Text accessibilityLiveRegion="polite" style={styles.undoText}>{message}</Text>
      <Pressable
        accessibilityLabel={`Undo: ${message}`}
        accessibilityRole="button"
        onPress={onUndo}
        hitSlop={8}
        style={({ pressed }) => [styles.undoBtn, pressed && styles.pressed]}
      >
        <Text style={styles.undoBtnText}>Undo</Text>
      </Pressable>
    </Animated.View>
  );
}

type StudioToolProps = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
};

function StudioTool({ label, icon, onPress, disabled, busy }: StudioToolProps) {
  const c = useTheme();
  const styles = makeToolStyles(c);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [styles.tool, (pressed || disabled) && styles.muted]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={c.accent} />
      ) : (
        <Ionicons name={icon} size={20} color={c.onSurface} />
      )}
    </Pressable>
  );
}

const makeToolStyles = (c: Palette) =>
  StyleSheet.create({
    tool: {
      width: 48,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: shapes.lg,
      borderWidth: brutal.border,
      borderColor: c.ink,
      backgroundColor: c.cardBg,
    },
    muted: { opacity: 0.55 },
  });

function makeStyles(c: Palette) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.surface,
    },
    header: {
      paddingHorizontal: 16,
    },
    lookbookButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 44,
      paddingHorizontal: 16,
      marginTop: 14,
      borderRadius: shapes.full,
      borderWidth: brutal.border,
      borderColor: '#111111',
      backgroundColor: c.lime,
    },
    lookbookLabel: { fontFamily: fonts.extraBold, fontSize: 14, color: '#111111' },
    toolbar: {
      flexDirection: 'row',
      gap: 6,
      marginHorizontal: 14,
      marginBottom: 10,
    },
    boardWrap: { flex: 1, marginHorizontal: 14, marginBottom: 8, paddingRight: brutal.shadow, paddingBottom: brutal.shadow },
    boardShadow: { position: 'absolute', top: brutal.shadow, left: brutal.shadow, right: 0, bottom: 0, borderRadius: shapes.xxl, backgroundColor: c.shadow },
    canvasBoard: { flex: 1, position: 'relative', overflow: 'hidden', borderRadius: shapes.xxl, borderWidth: brutal.border, borderColor: c.ink },
    gridVertical: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: c.outlineVariant },
    gridHorizontal: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: c.outlineVariant },
    emptyCanvasNotice: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
      paddingVertical: 10,
    },
    emptyFrame: {
      paddingVertical: 22,
      paddingHorizontal: 20,
      gap: 6,
      alignItems: 'center',
      width: '100%',
      maxWidth: 300,
    },
    emptyCanvasTitle: { fontFamily: fonts.extraBold, fontSize: 34, letterSpacing: -1.4, color: c.onSurface, includeFontPadding: false },
    emptyCanvasSubtitle: { fontFamily: fonts.medium, fontSize: 14, color: c.onSurfaceVariant, textAlign: 'center', lineHeight: 20 },
    undoBanner: {
      position: 'absolute',
      bottom: 16,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.cardBg,
      paddingLeft: 16,
      paddingRight: 6,
      paddingVertical: 6,
      borderRadius: shapes.full,
      borderWidth: brutal.border,
      borderColor: c.ink,
      gap: 12,
      zIndex: 1000,
    },
    undoText: {
      fontFamily: fonts.bold,
      fontSize: 13,
      color: c.onSurface,
    },
    undoBtn: {
      paddingHorizontal: 12,
      paddingVertical: 5,
      backgroundColor: c.lime,
      borderRadius: shapes.full,
      borderWidth: brutal.border,
      borderColor: '#111111',
    },
    undoBtnText: {
      fontFamily: fonts.extraBold,
      fontSize: 12,
      color: '#111111',
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: c.scrim,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
    },
    promptInput: {
      fontFamily: fonts.medium,
      fontSize: 15,
      color: c.onSurface,
      backgroundColor: c.surface,
      borderRadius: shapes.md,
      paddingHorizontal: 14,
      height: 48,
      borderWidth: brutal.border,
      borderColor: c.ink,
    },
    promptActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
    flexOne: { flex: 1 },
    exportPreviewWrap: {
      width: '100%',
      height: 300,
      borderRadius: shapes.lg,
      borderWidth: brutal.border,
      borderColor: c.ink,
      overflow: 'hidden',
      backgroundColor: c.imageBg,
    },
    exportPreviewImg: { width: '100%', height: '100%' },
    pressed: {
      opacity: 0.85,
    },
  });
}
