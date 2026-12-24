import { useEffect, useSyncExternalStore } from 'react';

let open = 0;
const listeners = new Set<() => void>();

function change(delta: number) {
  open += delta;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useSheetOpen = () => useSyncExternalStore(subscribe, () => open > 0);

export function useMarkSheetOpen() {
  useEffect(() => {
    change(1);
    return () => change(-1);
  }, []);
}
