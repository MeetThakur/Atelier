import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_CATEGORIES } from '../constants';
import { todayKey } from '../lib/dates';
import { deleteStoredImage, liftGarment, storeImage } from '../lib/files';
import { readPalette, type PiecePalette } from '../lib/palette';
import {
  exportFullBackup, loadDailyLogs, loadOutfits, loadPalettes, loadWardrobe,
  saveDailyLogs, saveOutfits, savePalettes, saveSnapshot, saveWardrobe, type Snapshot,
} from '../lib/storage';
import type { DailyLogEntry, Item, LookPiece, PieceDraft, SavedOutfit, Wardrobe } from '../types';

type Logs = Record<string, DailyLogEntry>;
type Data = { wardrobe: Wardrobe; looks: SavedOutfit[]; logs: Logs };
type Part = keyof Data;
export type LiftResult = 'done' | 'garment' | 'model';

const EMPTY: Data = { wardrobe: { items: [], categories: [...DEFAULT_CATEGORIES] }, looks: [], logs: {} };

const WRITERS: { [K in Part]: (value: Data[K]) => Promise<void> } = {
  wardrobe: saveWardrobe,
  looks: saveOutfits,
  logs: saveDailyLogs,
};

function useAtelierState() {
  const [data, setData] = useState<Data>(EMPTY);
  const [palettes, setPalettes] = useState<Record<string, PiecePalette>>({});
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const latest = useRef<Data>(EMPTY);
  const unread = useRef(new Set<Part>());
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const attempted = useRef(new Set<string>());

  const { items, categories } = data.wardrobe;
  const { looks, logs } = data;

  useEffect(() => {
    let active = true;
    void Promise.allSettled([loadWardrobe(), loadOutfits(), loadDailyLogs(), loadPalettes()]).then(([wardrobe, outfits, dailyLogs, saved]) => {
      if (!active) return;
      if (wardrobe.status === 'rejected') unread.current.add('wardrobe');
      if (outfits.status === 'rejected') unread.current.add('looks');
      if (dailyLogs.status === 'rejected') unread.current.add('logs');
      const next: Data = {
        wardrobe: wardrobe.status === 'fulfilled' ? wardrobe.value : EMPTY.wardrobe,
        looks: outfits.status === 'fulfilled' ? outfits.value : [],
        logs: dailyLogs.status === 'fulfilled' ? dailyLogs.value : {},
      };
      latest.current = next;
      setData(next);
      if (saved.status === 'fulfilled') setPalettes(saved.value);
      if (unread.current.size > 0) setSaveFailed(true);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const write = useCallback((task: () => Promise<void>): Promise<boolean> => {
    const result = queue.current.then(task).then(
      () => {
        setSaveFailed(unread.current.size > 0);
        return true;
      },
      () => {
        setSaveFailed(true);
        return false;
      },
    );
    queue.current = result;
    return result;
  }, []);

  const commit = useCallback((change: Partial<Data>): Promise<boolean> => {
    const next = { ...latest.current, ...change };
    latest.current = next;
    setData(next);
    const persist = <K extends Part>(part: K) =>
      change[part] === undefined || unread.current.has(part) ? Promise.resolve(change[part] === undefined) : write(() => WRITERS[part](next[part]));
    return Promise.all([persist('wardrobe'), persist('looks'), persist('logs')]).then((results) => results.every(Boolean));
  }, [write]);

  const commitItems = useCallback(
    (update: (current: Item[]) => Item[]) => commit({ wardrobe: { ...latest.current.wardrobe, items: update(latest.current.wardrobe.items) } }),
    [commit],
  );

  useEffect(() => {
    if (!loaded) return;
    const missing = items.filter((item) => !palettes[item.image] && !attempted.current.has(item.image)).slice(0, 12);
    if (missing.length === 0) return;
    missing.forEach((item) => attempted.current.add(item.image));
    void (async () => {
      const found: Record<string, PiecePalette> = {};
      for (const item of missing) {
        const palette = await readPalette(item.image);
        if (palette) found[item.image] = palette;
      }
      setPalettes((current) => {
        const next = { ...current, ...found };
        void savePalettes(next).catch(() => {});
        return next;
      });
    })();
  }, [items, palettes, loaded]);

  const addPieces = useCallback(async (drafts: PieceDraft[]): Promise<void> => {
    const stamp = Date.now();
    const added = await Promise.all(drafts.map(async (draft, index): Promise<Item> => {
      const id = `${stamp}-${index}`;
      return {
        id,
        name: draft.name.trim() || draft.category,
        category: draft.category,
        season: draft.season,
        image: await storeImage(draft.photoUri, id),
      };
    }));
    const known = latest.current.wardrobe.categories;
    void commitItems((current) => [...added.map((item) => (known.includes(item.category) ? item : { ...item, category: known[0] })), ...current]);
  }, [commitItems]);

  const updateItem = useCallback((id: string, changes: Partial<Omit<Item, 'id'>>) => {
    void commitItems((current) => current.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }, [commitItems]);

  const toggleFavorite = useCallback((id: string) => {
    void commitItems((current) => current.map((item) => (item.id === id ? { ...item, favorite: !item.favorite } : item)));
  }, [commitItems]);

  const takeOut = useCallback((id: string) => {
    void commitItems((current) => current.filter((item) => item.id !== id));
  }, [commitItems]);

  const putBack = useCallback((item: Item, index: number) => {
    void commitItems((current) => {
      if (current.some((other) => other.id === item.id)) return current;
      const next = [...current];
      next.splice(Math.min(index, next.length), 0, item);
      return next;
    });
  }, [commitItems]);

  const discardPhotos = useCallback((uris: (string | undefined)[]) => {
    const { wardrobe, looks: savedLooks } = latest.current;
    const used = new Set([
      ...wardrobe.items.flatMap((item) => [item.image, item.original]),
      ...savedLooks.flatMap((look) => look.pieces.map((piece) => piece.image)),
    ]);
    for (const uri of uris) if (uri && !used.has(uri)) deleteStoredImage(uri);
  }, []);

  const liftItem = useCallback(async (item: Item): Promise<LiftResult> => {
    const lifted = await liftGarment(item.image);
    if ('missing' in lifted) return lifted.missing;
    const image = await storeImage(lifted.uri, `${item.id}-c${Date.now()}`).catch(() => null);
    if (!image) return 'garment';
    const unchanged = latest.current.wardrobe.items.some((other) => other.id === item.id && other.image === item.image);
    if (!unchanged) {
      deleteStoredImage(image);
      return 'garment';
    }
    await commitItems((current) => current.map((other) => (other.id === item.id ? { ...other, image, original: other.original ?? item.image } : other)));
    discardPhotos([item.image]);
    return 'done';
  }, [commitItems, discardPhotos]);

  const addCategory = useCallback((name: string) => {
    const current = latest.current.wardrobe;
    const key = name.toLowerCase();
    if (!name || key === 'all' || current.categories.some((category) => category.toLowerCase() === key)) return;
    void commit({ wardrobe: { ...current, categories: [...current.categories, name] } });
  }, [commit]);

  const removeCategory = useCallback((name: string, destination: string) => {
    const current = latest.current.wardrobe;
    if (destination === name || !current.categories.includes(destination) || !current.categories.includes(name)) return;
    void commit({
      wardrobe: {
        categories: current.categories.filter((category) => category !== name),
        items: current.items.map((item) => (item.category === name ? { ...item, category: destination } : item)),
      },
    });
  }, [commit]);

  const setDay = useCallback((key: string, pieceIds: string[], outfitName?: string) => {
    const { wardrobe, logs: currentLogs } = latest.current;
    const previous = currentLogs[key]?.pieceIds ?? [];
    const next = { ...currentLogs };
    if (pieceIds.length > 0) next[key] = { dateKey: key, pieceIds, ...(outfitName ? { outfitName } : {}) };
    else delete next[key];

    const changed = wardrobe.items.map((item) => {
      const before = previous.includes(item.id);
      const after = pieceIds.includes(item.id);
      if (before === after) return item;
      if (after) {
        return {
          ...item,
          wearCount: (item.wearCount ?? 0) + 1,
          lastWornDate: item.lastWornDate && item.lastWornDate > key ? item.lastWornDate : key,
        };
      }
      const lastWornDate = Object.keys(next).filter((day) => next[day].pieceIds.includes(item.id)).sort().at(-1);
      return { ...item, wearCount: Math.max(0, (item.wearCount ?? 0) - 1), lastWornDate };
    });
    void commit({ logs: next, wardrobe: { ...wardrobe, items: changed } });
  }, [commit]);

  const wearToday = useCallback((pieceIds: string[], outfitName?: string) => setDay(todayKey(), pieceIds, outfitName), [setDay]);

  const restoreDay = useCallback((entry: DailyLogEntry): boolean => {
    if (latest.current.logs[entry.dateKey]) return false;
    setDay(entry.dateKey, entry.pieceIds, entry.outfitName);
    return true;
  }, [setDay]);

  const saveLook = useCallback((look: { id?: string; name: string; pieces: LookPiece[] }): SavedOutfit => {
    const current = latest.current.looks;
    const existing = current.find((candidate) => candidate.id === look.id);
    const saved: SavedOutfit = {
      id: existing?.id ?? `outfit-${Date.now()}`,
      name: look.name,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      pieces: look.pieces,
    };
    void commit({ looks: existing ? current.map((candidate) => (candidate.id === saved.id ? saved : candidate)) : [saved, ...current] });
    return saved;
  }, [commit]);

  const removeLook = useCallback((id: string) => {
    void commit({ looks: latest.current.looks.filter((look) => look.id !== id) });
  }, [commit]);

  const putBackLook = useCallback((look: SavedOutfit, index: number) => {
    const current = latest.current.looks;
    if (current.some((other) => other.id === look.id)) return;
    const next = [...current];
    next.splice(Math.min(index, next.length), 0, look);
    void commit({ looks: next });
  }, [commit]);

  const restore = useCallback(async (snapshot: Snapshot) => {
    const saved = await write(() => saveSnapshot(snapshot));
    if (!saved) throw new Error('Not saved');
    unread.current.clear();
    setSaveFailed(false);
    const next: Data = { wardrobe: { items: snapshot.items, categories: snapshot.categories }, looks: snapshot.outfits, logs: snapshot.dailyLogs };
    latest.current = next;
    setData(next);
  }, [write]);

  const exportBackup = useCallback(async (): Promise<string> => {
    if (unread.current.size > 0) throw new Error('Not everything could be read');
    await queue.current;
    return exportFullBackup();
  }, []);

  const wears = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const log of Object.values(logs)) for (const id of log?.pieceIds ?? []) counts[id] = (counts[id] ?? 0) + 1;
    for (const item of items) counts[item.id] = Math.max(counts[item.id] ?? 0, item.wearCount ?? 0);
    return counts;
  }, [logs, items]);

  return {
    items, categories, looks, logs, palettes, wears, loaded, saveFailed,
    addPieces, updateItem, toggleFavorite, takeOut, putBack, discardPhotos, liftItem,
    addCategory, removeCategory, setDay, wearToday, restoreDay, saveLook, removeLook, putBackLook,
    exportBackup, restore,
  };
}

export type Atelier = ReturnType<typeof useAtelierState>;

const AtelierContext = createContext<Atelier | null>(null);

export function AtelierProvider({ children }: { children: ReactNode }) {
  return <AtelierContext.Provider value={useAtelierState()}>{children}</AtelierContext.Provider>;
}

export function useAtelier(): Atelier {
  const value = useContext(AtelierContext);
  if (!value) throw new Error('useAtelier must be used inside AtelierProvider');
  return value;
}
