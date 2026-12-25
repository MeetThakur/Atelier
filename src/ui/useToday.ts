import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { todayKey, untilMidnight } from '../lib/dates';

function subscribe(notify: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  const wait = () => {
    timer = setTimeout(() => {
      notify();
      wait();
    }, untilMidnight() + 200);
  };
  const subscription = AppState.addEventListener('change', (state) => {
    if (state !== 'active') return;
    clearTimeout(timer);
    notify();
    wait();
  });
  wait();
  return () => {
    clearTimeout(timer);
    subscription.remove();
  };
}

export const useToday = () => useSyncExternalStore(subscribe, todayKey);
