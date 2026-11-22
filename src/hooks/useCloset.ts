import { useCallback, useEffect, useState } from 'react';
import type { Item, NewItemDraft, Wardrobe } from '../types';
import { DEFAULT_CATEGORIES } from '../constants';
import { deleteStoredImage, storeImage } from '../lib/files';
import { loadWardrobe, saveWardrobe, loadDailyLogs, saveDailyLogs } from '../lib/storage';

export function useCloset() {
  const [wardrobe, setWardrobe] = useState<Wardrobe>({ items: [], categories: [...DEFAULT_CATEGORIES] });
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [canSave, setCanSave] = useState(false);

  const setItems = useCallback((update: (items: Item[]) => Item[]) => {
    setWardrobe((current) => ({ ...current, items: update(current.items) }));
  }, []);

  useEffect(() => {
    loadWardrobe()
      .then((snapshot) => {
        setWardrobe(snapshot);
        setCanSave(true);
      })
      .catch(() => setSaveFailed(true))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded || !canSave) return;
    saveWardrobe(wardrobe)
      .then(() => setSaveFailed(false))
      .catch(() => setSaveFailed(true));
  }, [wardrobe, loaded, canSave]);

  const toggleFavorite = useCallback((id: string) => {
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, favorite: !item.favorite } : item
      )
    );
  }, [setItems]);

  const addItem = useCallback(
    async ({ photoUris, name, category, season }: NewItemDraft) => {
      const baseName = name.trim();
      const newItems = await Promise.all(
        photoUris.map(async (uri, index) => {
          const id = `${Date.now()}-${index}`;
          const image = uri.startsWith('file://') ? await storeImage(uri, id) : uri;
          const defaultLabel = 'Piece';
          const finalName = baseName
            ? (index === 0 ? baseName : `${baseName} ${index + 1}`)
            : (photoUris.length > 1 ? `${defaultLabel} ${index + 1}` : defaultLabel);

          const item: Item = {
            id,
            name: finalName,
            category,
            image,
            season: season || 'All-Season',
          };
          return item;
        })
      );
      setWardrobe((current) => ({
        ...current,
        items: [
          ...newItems.map((item) => current.categories.includes(item.category)
            ? item
            : { ...item, category: current.categories[0] }),
          ...current.items,
        ],
      }));
    },
    []
  );

  const removeItem = useCallback((item: Item) => {
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    deleteStoredImage(item.image);
  }, [setItems]);

  const updateItem = useCallback(
    (id: string, updates: Partial<Omit<Item, 'id' | 'image'>>) => {
      setItems((current) =>
        current.map((item) => (item.id === id ? { ...item, ...updates } : item))
      );
    },
    [setItems]
  );

  const logWorn = useCallback((id: string) => {
    const today = new Date().toISOString().split('T')[0];
    setItems((current) =>
      current.map((item) => {
        if (item.id !== id) return item;
        const currentCount = item.wearCount || 0;
        return {
          ...item,
          wearCount: currentCount + 1,
          lastWornDate: today,
        };
      })
    );

    // Sync to daily outfit logs in storage
    loadDailyLogs().then((logs) => {
      const existing = logs[today] || { dateKey: today, pieceIds: [] };
      if (!existing.pieceIds.includes(id)) {
        existing.pieceIds = [...existing.pieceIds, id];
      }
      logs[today] = existing;
      void saveDailyLogs(logs);
    }).catch(() => {});
  }, [setItems]);

  const syncDailyLogWears = useCallback(
    (dateKey: string, newPieceIds: string[], prevPieceIds: string[] = []) => {
      setItems((current) =>
        current.map((item) => {
          const wasInPrev = prevPieceIds.includes(item.id);
          const isInNew = newPieceIds.includes(item.id);

          if (!wasInPrev && isInNew) {
            const currentCount = item.wearCount || 0;
            return {
              ...item,
              wearCount: currentCount + 1,
              lastWornDate:
                item.lastWornDate && item.lastWornDate > dateKey
                  ? item.lastWornDate
                  : dateKey,
            };
          } else if (wasInPrev && !isInNew) {
            const currentCount = item.wearCount || 0;
            return {
              ...item,
              wearCount: Math.max(0, currentCount - 1),
              lastWornDate:
                item.lastWornDate === dateKey ? undefined : item.lastWornDate,
            };
          }
          return item;
        })
      );
    },
    [setItems]
  );

  const addCategory = useCallback((name: string) => {
    setWardrobe((current) => {
      const key = name.toLowerCase();
      if (!name || key === 'all' || current.categories.some((category) => category.toLowerCase() === key)) return current;
      return { ...current, categories: [...current.categories, name] };
    });
  }, []);

  const removeCategory = useCallback((name: string, destination: string) => {
    setWardrobe((current) => {
      if (destination === name || !current.categories.includes(destination) || !current.categories.includes(name)) return current;
      return {
        categories: current.categories.filter((category) => category !== name),
        items: current.items.map((item) => item.category === name ? { ...item, category: destination } : item),
      };
    });
  }, []);

  const restoreWardrobe = useCallback((snapshot: Wardrobe) => {
    setWardrobe(snapshot);
    setCanSave(true);
  }, []);

  return {
    ...wardrobe,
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
  };
}
