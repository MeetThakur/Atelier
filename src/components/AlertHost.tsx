import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View, type AlertButton } from 'react-native';
import { useTheme, type Palette } from '../theme';
import { BrutalButton, DialogCard } from './Brutal';

type AlertRequest = { id: number; title: string; message?: string; buttons: AlertButton[] };

let listener: ((request: AlertRequest) => void) | null = null;
let queue: AlertRequest[] = [];
let sequence = 0;

export function showAlert(title: string, message?: string, buttons?: AlertButton[]): void {
  const request = { id: ++sequence, title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }] };
  if (listener) listener(request);
  else queue.push(request);
}

export function AlertHost() {
  const c = useTheme();
  const styles = makeStyles(c);
  const [requests, setRequests] = useState<AlertRequest[]>([]);

  useEffect(() => {
    listener = (request) => setRequests((current) => [...current, request]);
    if (queue.length) {
      const pendingRequests = queue;
      queue = [];
      pendingRequests.forEach((request) => listener?.(request));
    }
    return () => {
      listener = null;
    };
  }, []);

  const active = requests[0];

  const dismiss = (button?: AlertButton) => {
    setRequests((current) => current.slice(1));
    button?.onPress?.();
  };

  if (!active) return null;

  const cancel = active.buttons.find((button) => button.style === 'cancel');
  const actions = active.buttons.filter((button) => button !== cancel);

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={() => dismiss(cancel)}>
      <View style={styles.scrim}>
        <Pressable accessibilityLabel="Dismiss" style={StyleSheet.absoluteFill} onPress={() => cancel && dismiss(cancel)} />
        <View accessibilityRole="alert" style={styles.center}>
          <DialogCard title={active.title} message={active.message}>
            <View style={styles.buttons}>
              {cancel && (
                <BrutalButton label={cancel.text ?? 'Cancel'} tone="paper" size="compact" style={styles.flex} onPress={() => dismiss(cancel)} />
              )}
              {actions.map((button, index) => (
                <BrutalButton
                  key={`${active.id}-${index}`}
                  label={button.text ?? 'OK'}
                  tone={button.style === 'destructive' ? 'pink' : 'lime'}
                  size="compact"
                  style={styles.flex}
                  onPress={() => dismiss(button)}
                />
              ))}
            </View>
          </DialogCard>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    scrim: { flex: 1, backgroundColor: c.scrim, alignItems: 'center', justifyContent: 'center', padding: 24 },
    center: { width: '100%', alignItems: 'center' },
    buttons: { flexDirection: 'row', gap: 10, marginTop: 8 },
    flex: { flex: 1 },
  });
