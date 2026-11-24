import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Animated, FlatList, Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
  DMSans_800ExtraBold,
} from '@expo-google-fonts/dm-sans';
import { DMMono_400Regular, DMMono_500Medium } from '@expo-google-fonts/dm-mono';
import { CategoryManager } from './src/components/CategoryManager';
import { WardrobeCategories } from './src/lib/categories';
import { Header } from './src/components/Header';
import { SearchBar } from './src/components/SearchBar';
import { CategoryChips } from './src/components/CategoryChips';
import { FilterModal } from './src/components/FilterModal';
import { ItemCard } from './src/components/ItemCard';
import { ItemDetailModal } from './src/components/ItemDetailModal';
import { ItemActionSheet } from './src/components/ItemActionSheet';
import { EmptyArchive, EmptyState, type PhotoSource } from './src/components/EmptyState';
import { AddItemModal } from './src/components/AddItemModal';
import { OutfitCanvas } from './src/components/OutfitCanvas';
import type { CanvasBackdrop, CanvasPieceData } from './src/components/studio/canvasTypes';
import { StatsScreen } from './src/components/StatsScreen';
import { BottomNavBar } from './src/components/BottomNavBar';
import { BackupModal } from './src/components/BackupModal';
import { useCloset } from './src/hooks/useCloset';
import { useMotionEnabled } from './src/hooks/useMotion';
import { formatSeason } from './src/lib/format';
import { pickImage, pickImages } from './src/lib/images';
import type { AppTab, Category, Item, Season, SortMode } from './src/types';
import { ThemeProvider, useTheme, useThemeMode, fonts, shapes, type Palette } from './src/theme';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

SplashScreen.preventAutoHideAsync().catch(() => {});

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  let s = (seed + 1) * 12345;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const rnd = s / 233280;
    const j = Math.floor(rnd * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

const SORT_OPTIONS: { id: SortMode; label: string; description: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'newest', label: 'Recently added', description: 'Most recently photographed pieces first', icon: 'time-outline' },
  { id: 'favorites', label: 'Favorites first', description: 'Your favorited wardrobe staples first', icon: 'heart-outline' },
  { id: 'name', label: 'Name (A–Z)', description: 'Sorted alphabetically by piece name', icon: 'text-outline' },
  { id: 'random', label: 'Shuffle', description: 'Arrange pieces in a random order', icon: 'shuffle-outline' },
];

function AtelierApp() {
  const c = useTheme();
  const { isDark } = useThemeMode();
  const insets = useSafeAreaInsets();
  const styles = makeStyles(c);
  const {
    items,
    categories,
    addCategory,
    removeCategory,
    loaded,
    saveFailed,
    toggleFavorite,
    addItem,
    removeItem,
    updateItem,
    logWorn,
    syncDailyLogWears,
    restoreWardrobe,
  } = useCloset();

  const [activeTab, setActiveTab] = useState<AppTab>('archive');
  const [canvasPieces, setCanvasPieces] = useState<CanvasPieceData[]>([]);
  const [backdrop, setBackdrop] = useState<CanvasBackdrop>('silk');
  const [category, setCategory] = useState<Category>('All');
  const [season, setSeason] = useState<Season | 'All'>('All');
  const [query, setQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [photoDraft, setPhotoDraft] = useState<string[] | null>(null);
  const [selectingPhoto, setSelectingPhoto] = useState<PhotoSource | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [sortModalOpen, setSortModalOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [actionSheetItem, setActionSheetItem] = useState<Item | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [randomSeed, setRandomSeed] = useState(0);

  const [tabFadeAnim] = useState(() => new Animated.Value(1));
  const motionEnabled = useMotionEnabled();

  const handleTabChange = (nextTab: AppTab) => {
    if (nextTab === activeTab) return;
    if (!motionEnabled) {
      tabFadeAnim.setValue(1);
      setActiveTab(nextTab);
      return;
    }
    Animated.timing(tabFadeAnim, {
      toValue: 0,
      duration: 65,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) return;
      setActiveTab(nextTab);
      Animated.timing(tabFadeAnim, {
        toValue: 1,
        duration: 110,
        useNativeDriver: true,
      }).start();
    });
  };

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = items.filter((item) => {
      const inCategory = category === 'All' || item.category === category;
      const inSeason =
        season === 'All' ||
        item.season === season ||
        (!item.season && season === 'All-Season');
      const inQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.season || 'All-Season').toLowerCase().includes(q) ||
        formatSeason(item.season).toLowerCase().includes(q);
      return inCategory && inSeason && inQuery && (!favoritesOnly || item.favorite);
    });

    if (sortMode === 'favorites') {
      list = [...list].sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0));
    } else if (sortMode === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortMode === 'random') {
      list = seededShuffle(list, randomSeed);
    }

    return list;
  }, [items, category, season, query, sortMode, randomSeed, favoritesOnly]);

  const catalogNumbers = useMemo(() => {
    const map: Record<string, number> = {};
    items.forEach((item, index) => {
      map[item.id] = items.length - index;
    });
    return map;
  }, [items]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: items.length };
    for (const item of items) counts[item.category] = (counts[item.category] ?? 0) + 1;
    for (const name of categories) counts[name] = counts[name] ?? 0;
    return counts;
  }, [items, categories]);

  const currentSelectedItem = useMemo(() => {
    if (!selectedItem) return null;
    return items.find((i) => i.id === selectedItem.id) || selectedItem;
  }, [items, selectedItem]);

  const currentActionSheetItem = useMemo(() => {
    if (!actionSheetItem) return null;
    return items.find((i) => i.id === actionSheetItem.id) || actionSheetItem;
  }, [items, actionSheetItem]);

  const handleRemoveItem = (item: Item) => {
    removeItem(item);
    if (items.length === 1) {
      clearAllFilters();
      setSearchOpen(false);
    }
    setCanvasPieces((pieces) => pieces.filter((piece) => piece.item.id !== item.id));
  };

  const clearAllFilters = () => {
    setQuery('');
    setCategory('All');
    setSeason('All');
    setFavoritesOnly(false);
  };

  const hasActiveFilters = Boolean(query.trim()) || category !== 'All' || season !== 'All' || favoritesOnly;
  const hasFavorites = items.some((item) => item.favorite);
  const currentSortLabel = SORT_OPTIONS.find((option) => option.id === sortMode)?.label;

  const handleFirstPhoto = async (source: PhotoSource) => {
    if (selectingPhoto !== null) return;
    setSelectingPhoto(source);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const photos = source === 'camera' ? [await pickImage(true)] : await pickImages(8);
      const selected = photos.filter((photo): photo is string => photo !== null);
      if (selected.length > 0) setPhotoDraft(selected);
    } catch {
      Alert.alert('Could not open photos', 'Try opening the camera or photo library again.');
    } finally {
      setSelectingPhoto(null);
    }
  };

  const archiveHeader = (
    <Header
      totalPieces={loaded ? items.length : null}
      searchActive={searchOpen}
      onToggleSearch={() => {
        if (searchOpen) setQuery('');
        setSearchOpen(!searchOpen);
      }}
      onOpenBackup={() => setBackupModalOpen(true)}
      onManageCategories={loaded ? () => setCategoriesOpen(true) : undefined}
      onAdd={items.length > 0 ? () => setPhotoDraft([]) : undefined}
    />
  );

  const screens = (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <Animated.View style={[styles.tabContentWrap, { opacity: tabFadeAnim }]}>
        {activeTab === 'archive' && (
          <View style={styles.container}>
            {saveFailed && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>
                  Changes could not be saved to device storage.
                </Text>
              </View>
            )}

            {loaded && items.length === 0 ? (
              <ScrollView contentContainerStyle={[styles.scrollContent, styles.firstRun]} showsVerticalScrollIndicator={false}>
                {archiveHeader}
                <EmptyArchive selecting={selectingPhoto} onSelect={handleFirstPhoto} motionEnabled={motionEnabled} />
              </ScrollView>
            ) : (
              <FlatList
                data={visibleItems}
                numColumns={2}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                ListHeaderComponent={
                  <>
                    {archiveHeader}

                    {searchOpen && items.length > 0 && <SearchBar value={query} onChange={setQuery} />}

                    {items.length > 0 && (
                      <>
                        <View style={styles.categoryRow}>
                          <CategoryChips value={category} onChange={setCategory} counts={categoryCounts} />
                        </View>
                        <View style={styles.archiveTools}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Filter by season. ${season === 'All' ? 'Any season' : formatSeason(season)}`}
                            onPress={() => setFilterModalOpen(true)}
                            style={({ pressed }) => [styles.tool, season !== 'All' && styles.toolActive, pressed && styles.pressed]}
                          >
                            <Ionicons name="options-outline" size={14} color={season === 'All' ? c.onSurface : c.accent} />
                            <Text style={[styles.toolLabel, season !== 'All' && styles.activeToolLabel]} numberOfLines={1}>
                              {(season === 'All' ? 'Season' : formatSeason(season)).toUpperCase()}
                            </Text>
                          </Pressable>

                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Show favorites only"
                            accessibilityState={{ selected: favoritesOnly }}
                            onPress={() => {
                              void Haptics.selectionAsync();
                              setFavoritesOnly((active) => !active);
                            }}
                            style={({ pressed }) => [styles.tool, favoritesOnly && styles.toolActive, pressed && styles.pressed]}
                          >
                            <Ionicons name={favoritesOnly ? 'heart' : 'heart-outline'} size={14} color={favoritesOnly ? c.accent : c.onSurface} />
                            <Text style={[styles.toolLabel, favoritesOnly && styles.activeToolLabel]} numberOfLines={1}>LOVED</Text>
                          </Pressable>

                          {hasActiveFilters && (
                            <Pressable accessibilityRole="button" accessibilityLabel="Reset filters" onPress={clearAllFilters} style={({ pressed }) => [styles.reset, pressed && styles.pressed]}>
                              <Ionicons name="close" size={14} color={c.accent} />
                            </Pressable>
                          )}

                          <View style={styles.toolSpacer} />

                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Sort archive. ${currentSortLabel}`}
                            onPress={() => setSortModalOpen(true)}
                            style={({ pressed }) => [styles.sortTool, pressed && styles.pressed]}
                          >
                            <Text style={styles.sortPrefix}>SORT</Text>
                            <Text style={styles.toolLabel} numberOfLines={1}>{currentSortLabel?.toUpperCase()}</Text>
                            <Ionicons name="chevron-down" size={12} color={c.onSurfaceVariant} />
                          </Pressable>
                        </View>
                      </>
                    )}
                  </>
                }
                ListEmptyComponent={
                  loaded ? <EmptyState onClear={clearAllFilters} noFavorites={favoritesOnly && !hasFavorites} /> : (
                    <ActivityIndicator accessibilityLabel="Loading archive" color={c.accent} style={styles.loader} />
                  )
                }
                renderItem={({ item, index }) => (
                  <View style={[styles.gridCell, index % 2 === 0 ? styles.leftCell : styles.rightCell]}>
                    <ItemCard
                      item={item}
                      catalogNo={catalogNumbers[item.id]}
                      onPress={() => setSelectedItem(item)}
                      onOpenMenu={() => setActionSheetItem(item)}
                      onToggleFavorite={toggleFavorite}
                      motionEnabled={motionEnabled}
                    />
                  </View>
                )}
              />
            )}
          </View>
        )}

        {activeTab === 'canvas' && (
          <OutfitCanvas
            items={items}
            canvasPieces={canvasPieces}
            motionEnabled={motionEnabled}
            setCanvasPieces={setCanvasPieces}
            backdrop={backdrop}
            onBackdropChange={setBackdrop}
            onAddToArchive={() => setPhotoDraft([])}
          />
        )}

        {activeTab === 'stats' && (
          <StatsScreen
            items={items}
            onSyncDailyWear={syncDailyLogWears}
          />
        )}
      </Animated.View>

      <BottomNavBar activeTab={activeTab} onTabChange={handleTabChange} />

      <AddItemModal
        visible={photoDraft !== null}
        initialPhotos={photoDraft ?? undefined}
        onClose={() => setPhotoDraft(null)}
        onAdd={addItem}
      />

      <CategoryManager
        visible={categoriesOpen}
        items={items}
        onClose={() => setCategoriesOpen(false)}
        onAdd={addCategory}
        onRemove={(name, destination) => {
          removeCategory(name, destination);
          if (category === name) setCategory('All');
          setCanvasPieces((pieces) => pieces.map((piece) => piece.item.category === name
            ? { ...piece, item: { ...piece.item, category: destination } }
            : piece));
        }}
      />

      <FilterModal
        visible={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        selectedSeason={season}
        onSeasonChange={setSeason}
        resultCount={visibleItems.length}
      />

      <Modal
        visible={sortModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSortModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalScrim} onPress={() => setSortModalOpen(false)} />
          <View style={[styles.sortSheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetKicker}>ORDER OF THE RAIL</Text>
            <Text style={styles.sheetTitle}>Sort archive</Text>

            <View style={styles.sortOptionsList}>
              {SORT_OPTIONS.map((opt) => {
                const isSelected = opt.id === sortMode;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      if (opt.id === 'random') {
                        setRandomSeed((s) => s + 1);
                      }
                      setSortMode(opt.id);
                      setSortModalOpen(false);
                    }}
                    style={({ pressed }) => [
                      styles.sortOptionRow,
                      isSelected && styles.sortOptionRowActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      name={opt.icon}
                      size={18}
                      color={isSelected ? c.accent : c.onSurfaceVariant}
                    />

                    <View style={styles.optTextCol}>
                      <Text style={[styles.optLabel, isSelected && styles.optLabelActive]}>
                        {opt.label}
                      </Text>
                      <Text style={styles.optDesc}>{opt.description}</Text>
                    </View>

                    {isSelected && (
                      <View style={styles.selectedMark} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>

      <ItemDetailModal
        item={currentSelectedItem}
        visible={currentSelectedItem !== null}
        onClose={() => setSelectedItem(null)}
        onToggleFavorite={toggleFavorite}
        onRemove={handleRemoveItem}
        onUpdate={updateItem}
        onLogWorn={logWorn}
      />

      <ItemActionSheet
        item={currentActionSheetItem}
        visible={currentActionSheetItem !== null}
        onClose={() => setActionSheetItem(null)}
        onToggleFavorite={toggleFavorite}
        onRemove={handleRemoveItem}
        onOpenDetails={(item: Item) => setSelectedItem(item)}
      />

      <BackupModal
        visible={backupModalOpen}
        onClose={() => setBackupModalOpen(false)}
        onRestoreSuccess={(snapshot) => {
          setCanvasPieces([]);
          clearAllFilters();
          restoreWardrobe(snapshot);
        }}
      />
    </SafeAreaView>
  );

  return <WardrobeCategories.Provider value={categories}>{screens}</WardrobeCategories.Provider>;
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    DMSans_800ExtraBold,
    DMMono_400Regular,
    DMMono_500Medium,
  });

  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      setReady(true);
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setReady(true);
      SplashScreen.hideAsync().catch(() => {});
    }, 2500);
    return () => clearTimeout(timeout);
  }, []);

  if (!ready && !fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AtelierApp />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: c.surface,
    },
    tabContentWrap: {
      flex: 1,
    },
    container: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: 20,
      paddingBottom: 24,
      width: '100%',
      maxWidth: 760,
      alignSelf: 'center',
    },
    firstRun: { flexGrow: 1, paddingBottom: 0 },
    errorBanner: {
      backgroundColor: c.errorContainer,
      borderRadius: shapes.sm,
      padding: 10,
      marginVertical: 6,
      marginHorizontal: 20,
      borderWidth: 1,
      borderColor: c.error,
    },
    errorBannerText: {
      fontFamily: fonts.semiBold,
      color: c.onErrorContainer,
      fontSize: 12,
      textAlign: 'center',
    },
    categoryRow: { marginTop: 10 },
    archiveTools: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 14,
      paddingTop: 2,
      paddingBottom: 8,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.outline,
    },
    tool: { flexDirection: 'row', alignItems: 'center', minHeight: 36, gap: 5, paddingHorizontal: 8, borderRadius: shapes.sm, flexShrink: 1 },
    toolActive: { backgroundColor: c.accentContainer },
    reset: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center' },
    sortTool: { flexDirection: 'row', alignItems: 'center', minHeight: 36, gap: 5, flexShrink: 1 },
    sortPrefix: { fontFamily: fonts.mono, color: c.onSurfaceVariant, fontSize: 10, letterSpacing: 1 },
    toolLabel: { fontFamily: fonts.monoMedium, color: c.onSurface, fontSize: 10.5, letterSpacing: 1, flexShrink: 1 },
    activeToolLabel: { color: c.accent },
    toolSpacer: { flex: 1 },
    gridCell: { width: '50%', paddingBottom: 22 },
    leftCell: { paddingRight: 7 },
    rightCell: { paddingLeft: 7 },
    loader: { padding: 36 },
    modalBackdrop: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: c.scrim,
    },
    modalScrim: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    },
    sortSheet: {
      backgroundColor: c.surfaceContainerLow,
      borderTopLeftRadius: shapes.xxl,
      borderTopRightRadius: shapes.xxl,
      paddingHorizontal: 22,
      paddingTop: 10,
      paddingBottom: 32,
    },
    sheetHandle: {
      alignSelf: 'center',
      width: 36,
      height: 3,
      borderRadius: 2,
      backgroundColor: c.outline,
      marginBottom: 18,
    },
    sheetKicker: { fontFamily: fonts.monoMedium, fontSize: 10, letterSpacing: 1.6, color: c.accent },
    sheetTitle: {
      fontFamily: fonts.editorial,
      color: c.onSurface,
      fontSize: 38,
      lineHeight: 44,
      marginBottom: 10,
    },
    sortOptionsList: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: c.outline,
    },
    sortOptionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 14,
      paddingHorizontal: 4,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.outline,
      gap: 14,
    },
    sortOptionRowActive: {},
    selectedMark: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.accent },
    optTextCol: {
      flex: 1,
    },
    optLabel: {
      fontFamily: fonts.medium,
      color: c.onSurface,
      fontSize: 15,
      marginBottom: 2,
    },
    optLabelActive: {
      fontFamily: fonts.semiBold,
    },
    optDesc: {
      fontFamily: fonts.regular,
      color: c.onSurfaceVariant,
      fontSize: 12,
    },
    pressed: {
      opacity: 0.6,
    },
  });
