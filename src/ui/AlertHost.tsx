import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View, type AlertButton } from 'react-native';
import { useTheme } from '../theme';
import { Button } from './Button';
import { Type } from './Type';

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
  const [requests, setRequests] = useState<AlertRequest[]>([]);

  useEffect(() => {
    listener = (request) => setRequests((current) => [...current, request]);
    const waiting = queue;
    queue = [];
    waiting.forEach((request) => listener?.(request));
    return () => {
      listener = null;
    };
  }, []);

  const active = requests[0];
  if (!active) return null;

  const dismiss = (button?: AlertButton) => {
    setRequests((current) => current.slice(1));
    button?.onPress?.();
  };
  const cancel = active.buttons.find((button) => button.style === 'cancel');
  const actions = active.buttons.filter((button) => button !== cancel);

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => dismiss(cancel)}>
      <View style={[styles.scrim, { backgroundColor: c.scrim }]}>
        <Pressable accessibilityLabel="Dismiss" style={StyleSheet.absoluteFill} onPress={() => cancel && dismiss(cancel)} />
        <View accessibilityRole="alert" style={[styles.card, { backgroundColor: c.bg }]}>
          <Type variant="heading">{active.title}</Type>
          {active.message ? <Type color={c.ink2} style={styles.message}>{active.message}</Type> : null}
          <View style={styles.actions}>
            {actions.map((button, index) => (
              <Button key={`${active.id}-${index}`} label={button.text ?? 'OK'} tone={button.style === 'destructive' ? 'danger' : 'solid'} onPress={() => dismiss(button)} />
            ))}
            {cancel && <Button label={cancel.text ?? 'Cancel'} tone="soft" onPress={() => dismiss(cancel)} />}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: { width: '100%', maxWidth: 380, borderRadius: 28, borderCurve: 'continuous', padding: 24 },
  message: { marginTop: 8 },
  actions: { marginTop: 22, gap: 8 },
});
