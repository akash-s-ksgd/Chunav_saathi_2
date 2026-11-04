'use client';

import { useCallback, useState, useSyncExternalStore, type Dispatch, type SetStateAction } from 'react';

const storedValues = new Map<string, unknown>();
const subscribers = new Map<string, Set<() => void>>();

function emitChange(key: string) {
  subscribers.get(key)?.forEach((notify) => notify());
}

function subscribe(key: string, notify: () => void) {
  let keySubscribers = subscribers.get(key);
  if (!keySubscribers) {
    keySubscribers = new Set();
    subscribers.set(key, keySubscribers);
  }
  keySubscribers.add(notify);

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== key && event.key !== null) return;
    storedValues.delete(key);
    emitChange(key);
  };
  window.addEventListener('storage', handleStorage);

  return () => {
    keySubscribers?.delete(notify);
    if (!keySubscribers?.size) subscribers.delete(key);
    window.removeEventListener('storage', handleStorage);
  };
}

function parseValue(value: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

function readStoredValue<T>(
  key: string,
  initialValue: T,
  isValid: (value: unknown) => value is T
): T {
  if (storedValues.has(key)) {
    const stored = storedValues.get(key);
    return isValid(stored) ? stored : initialValue;
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      storedValues.set(key, initialValue);
      return initialValue;
    }

    const parsed = parseValue(raw);
    if (isValid(parsed)) {
      storedValues.set(key, parsed);
      return parsed;
    }

    console.warn('Ignoring invalid persisted preference:', key);
    window.localStorage.removeItem(key);
  } catch (error) {
    console.error(
      'Could not read persisted preference:',
      key,
      error instanceof Error ? error.name : 'unknown-error'
    );
  }

  storedValues.set(key, initialValue);
  return initialValue;
}

export function usePersistentState<T>(
  key: string,
  initialValue: T,
  isValid: (value: unknown) => value is T,
  restoreStoredValue = true
): [T, Dispatch<SetStateAction<T>>] {
  const [localOverride, setLocalOverride] = useState<{ initialValue: T } | null>(null);
  const locallyUpdated = localOverride !== null && Object.is(localOverride.initialValue, initialValue);

  const getSnapshot = useCallback(() => {
    if (!restoreStoredValue && !locallyUpdated) return initialValue;
    return readStoredValue(key, initialValue, isValid);
  }, [initialValue, isValid, key, locallyUpdated, restoreStoredValue]);
  const getServerSnapshot = useCallback(() => initialValue, [initialValue]);
  const subscribeToKey = useCallback(
    (notify: () => void) => subscribe(key, notify),
    [key]
  );
  const value = useSyncExternalStore(subscribeToKey, getSnapshot, getServerSnapshot);

  const setValue = useCallback<Dispatch<SetStateAction<T>>>((nextValue) => {
    const currentValue = !restoreStoredValue && !locallyUpdated
      ? initialValue
      : readStoredValue(key, initialValue, isValid);
    const next = typeof nextValue === 'function'
      ? (nextValue as (previous: T) => T)(currentValue)
      : nextValue;
    if (!isValid(next)) throw new TypeError(`Invalid value for persisted preference: ${key}`);

    if (!restoreStoredValue) setLocalOverride({ initialValue });
    storedValues.set(key, next);
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch (error) {
      console.error(
        'Could not save persisted preference:',
        key,
        error instanceof Error ? error.name : 'unknown-error'
      );
    }
    emitChange(key);
  }, [initialValue, isValid, key, locallyUpdated, restoreStoredValue]);

  return [value, setValue];
}
