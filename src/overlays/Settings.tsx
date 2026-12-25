import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import * as Sharing from 'expo-sharing';
import { plural } from '../lib/format';
import { parseBackup, type Snapshot } from '../lib/storage';
import { useAtelier } from '../store/atelier';
import { fonts, useTheme, useThemeMode, type ThemeMode } from '../theme';
import { showAlert } from '../ui/AlertHost';
import { Button, Chip, IconButton } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { Sheet } from '../ui/Sheet';
import { showToast } from '../ui/Toast';
import { Type } from '../ui/Type';
import { Field, MODEL_WAITING } from './PieceDetail';

const MODES: { id: ThemeMode; label: string }[] = [
  { id: 'system', label: 'Match phone' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

export function Settings({ onClose }: { onClose: () => void }) {
  const c = useTheme();
  const { mode, setMode } = useThemeMode();
  const { items, categories, palettes, liftItem, exportBackup, restore } = useAtelier();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<'export' | 'restore' | 'clean' | null>(null);
  const [cleaning, setCleaning] = useState({ done: 0, total: 0 });
  const cluttered = items.filter((item) => palettes[item.image] && !palettes[item.image].cutout);

  const clean = async () => {
    setBusy('clean');
    let done = 0;
    let waiting = false;
    for (let i = 0; i < cluttered.length && !waiting; i++) {
      setCleaning({ done: i, total: cluttered.length });
      const result = await liftItem(cluttered[i]);
      if (result === 'done') done++;
      waiting = result === 'model';
    }
    setBusy(null);
    if (waiting) showAlert(MODEL_WAITING.title, MODEL_WAITING.message);
    else if (done > 0) showToast(`${plural(done, 'photo')} cleaned up`);
    else showAlert('No garments found', 'Those photos need a plainer background. Try photographing the pieces flat on a bed or the floor.');
  };

  const save = async () => {
    setBusy('export');
    try {
      const file = new File(Paths.cache, `atelier-backup-${Date.now()}.json`);
      file.create();
      file.write(await exportBackup());
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save your Atelier backup' });
      else showAlert('Sharing isn’t available', 'This phone has no app that can save the file.');
    } catch {
      showAlert('Couldn’t make the backup', 'Try again in a moment.');
    } finally {
      setBusy(null);
    }
  };

  const open = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', 'application/octet-stream'], copyToCacheDirectory: true });
    if (result.canceled) return;
    let snapshot: Snapshot;
    try {
      snapshot = parseBackup(await new File(result.assets[0].uri).text());
    } catch {
      return showAlert('Couldn’t read that file', 'Choose a backup that was saved from Atelier. Nothing has changed.');
    }
    const contents = `${plural(snapshot.items.length, 'piece')} and ${plural(snapshot.outfits.length, 'look')}`;
    showAlert('Replace your closet?', `This backup has ${contents}. It replaces everything here now.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Replace',
        style: 'destructive',
        onPress: () => {
          setBusy('restore');
          void (async () => {
            try {
              await restore(snapshot);
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              showToast(`${contents} restored`);
            } catch {
              showAlert('Couldn’t restore the backup', 'Your phone may be low on storage. Nothing has changed.');
            } finally {
              setBusy(null);
            }
          })();
        },
      },
    ]);
  };

  if (editing) return <Categories onClose={() => setEditing(false)} />;

  return (
    <Sheet title="Settings" onClose={onClose}>
      <Field label="Appearance">
        <View style={styles.wrap}>
          {MODES.map((option) => <Chip key={option.id} label={option.label} selected={mode === option.id} onPress={() => { void Haptics.selectionAsync(); setMode(option.id); }} />)}
        </View>
      </Field>
      <View style={[styles.rows, { borderColor: c.line }]}>
        <Row title="Categories" note={categories.join(', ')} onPress={() => setEditing(true)} />
        {(cluttered.length > 0 || busy === 'clean') && (
          <Row
            title={busy === 'clean' ? `Cleaning up ${cleaning.done + 1} of ${cleaning.total}` : 'Clean up photos'}
            note={busy === 'clean' ? 'Keep this open until it finishes.' : `Remove the background from ${plural(cluttered.length, 'photo')}`}
            disabled={busy !== null}
            onPress={clean}
          />
        )}
        <Row title={busy === 'export' ? 'Preparing…' : 'Save a backup'} note="Names, looks and diary. Photos aren’t included." disabled={busy !== null} onPress={save} />
        <Row title={busy === 'restore' ? 'Restoring…' : 'Restore a backup'} note="Works best on the phone that has the photos." disabled={busy !== null} onPress={open} />
      </View>
      <Type variant="small" color={c.ink2} style={styles.private}>Your clothes, looks and diary are stored only on this phone.</Type>
    </Sheet>
  );
}

function Row({ title, note, onPress, disabled }: { title: string; note: string; onPress: () => void; disabled?: boolean }) {
  const c = useTheme();
  return (
    <Press accessibilityLabel={title} accessibilityHint={note} disabled={disabled} onPress={onPress} depth={0.985} style={[styles.row, { borderColor: c.line }]}>
      <View style={styles.flex}>
        <Type variant="label">{title}</Type>
        <Type variant="small" color={c.ink2} numberOfLines={1}>{note}</Type>
      </View>
      <Icon name="right" size={20} color={c.ink3} />
    </Press>
  );
}

function Categories({ onClose }: { onClose: () => void }) {
  const c = useTheme();
  const { items, categories, addCategory, removeCategory } = useAtelier();
  const [name, setName] = useState('');
  const [removing, setRemoving] = useState<string | null>(null);

  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const item of items) result[item.category] = (result[item.category] ?? 0) + 1;
    return result;
  }, [items]);

  const next = name.trim();
  const key = next.toLowerCase();
  const error = key === 'all' ? '“All” is already used for the whole closet.' : categories.some((category) => category.toLowerCase() === key) ? 'You already have that one.' : null;

  const add = () => {
    if (!next || error) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    addCategory(next);
    setName('');
  };

  const remove = (category: string) => {
    if (counts[category]) return setRemoving(category);
    removeCategory(category, categories.find((other) => other !== category)!);
  };

  if (removing) {
    return (
      <Sheet key="move" title={`Remove ${removing}`} onClose={() => setRemoving(null)}>
        <Type color={c.ink2} style={styles.lead}>Where should {counts[removing] === 1 ? 'its one piece' : `its ${counts[removing]} pieces`} go?</Type>
        <View style={styles.wrap}>
          {categories.filter((category) => category !== removing).map((category) => (
            <Chip key={category} role="button" label={category} selected={false} onPress={() => { void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); removeCategory(removing, category); setRemoving(null); }} />
          ))}
        </View>
      </Sheet>
    );
  }

  return (
    <Sheet key="list" title="Categories" onClose={onClose}>
      <View style={styles.addRow}>
        <TextInput
          value={name}
          onChangeText={setName}
          onSubmitEditing={add}
          placeholder="New category, like Outerwear"
          placeholderTextColor={c.ink2}
          selectionColor={c.ink}
          cursorColor={c.ink}
          maxLength={32}
          autoCapitalize="words"
          returnKeyType="done"
          accessibilityLabel="New category"
          style={[styles.input, { backgroundColor: c.surface, color: c.ink }]}
        />
        <Button label="Add" disabled={!next || Boolean(error)} onPress={add} />
      </View>
      {error && next ? <Type variant="small" color={c.danger} style={styles.error}>{error}</Type> : null}
      <View style={styles.rows}>
        {categories.map((category) => (
          <View key={category} style={[styles.row, { borderColor: c.line }]}>
            <View style={styles.flex}>
              <Type variant="label">{category}</Type>
              <Type variant="small" color={c.ink2}>{plural(counts[category] ?? 0, 'piece')}</Type>
            </View>
            <IconButton icon="trash" label={`Remove ${category}`} color={c.ink2} disabled={categories.length === 1} onPress={() => remove(category)} style={styles.trash} />
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  lead: { marginBottom: 16 },
  rows: { marginTop: 4 },
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, gap: 12 },
  trash: { marginRight: -12 },
  private: { marginTop: 18 },
  addRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  input: { flex: 1, minHeight: 54, borderRadius: 27, paddingHorizontal: 22, fontFamily: fonts.medium, fontSize: 16 },
  error: { marginBottom: 12, marginLeft: 22 },
});
