import { useSyncExternalStore } from 'react';
import { mergeConfig, mergeDelta } from '@/services/configMerge';
import { DEFAULT_USER_CONFIG, type UserDashboardConfig } from '@/types/userConfig';
import type { Hass } from './runtime';

// Saved per HA user on the HA server (frontend/set_user_data), so settings follow the user to every device.
export const USER_DATA_KEY = 'at_home_cards';
type Patch = Partial<UserDashboardConfig> | ((prev: UserDashboardConfig) => Partial<UserDashboardConfig>);
type Store = { value: UserDashboardConfig; edited: boolean; listeners: Set<() => void>; timer?: ReturnType<typeof setTimeout> };

const stores = new Map<string, Store>();
const saved = (c: UserDashboardConfig) => ({ rooms: c.rooms, preferences: c.preferences, entities: c.entities });
const localKey = (user: string) => 'ahc.pro.preferences.' + user;
// Releases up to v0.2.20 saved settings under the old ATC prefix; still read it so nobody loses them.
const legacyKey = (user: string) => 'atc.pro.preferences.' + user;
// Set while localStorage holds changes HA did not accept (offline, or too large).
const unsyncedKey = (user: string) => localKey(user) + '.unsynced';

function readLocal(user: string): Partial<UserDashboardConfig> | null {
  try { return JSON.parse(localStorage.getItem(localKey(user)) ?? localStorage.getItem(legacyKey(user)) ?? 'null'); } catch { return null; }
}

function write(hass: Hass, user: string, value: UserDashboardConfig) {
  try { localStorage.setItem(localKey(user), JSON.stringify(saved(value))); } catch { /* full or blocked */ }
  hass.callWS({ type: 'frontend/set_user_data', key: USER_DATA_KEY, value: saved(value) })
    .then(() => { try { localStorage.removeItem(unsyncedKey(user)); } catch { /* ignore */ } })
    .catch(() => { try { localStorage.setItem(unsyncedKey(user), '1'); } catch { /* ignore */ } });
}

function publish(store: Store, value: UserDashboardConfig) {
  store.value = value;
  store.listeners.forEach((notify) => notify());
}

function storeFor(hass: Hass): Store {
  const user = hass.user?.id ?? 'local';
  let store = stores.get(user);
  if (store) return store;
  const local = readLocal(user);
  const created: Store = { value: mergeConfig(DEFAULT_USER_CONFIG, local ?? {}), edited: false, listeners: new Set() };
  stores.set(user, created);
  let unsynced = false;
  try { unsynced = localStorage.getItem(unsyncedKey(user)) === '1'; } catch { /* ignore */ }
  hass.callWS<{ value?: Partial<UserDashboardConfig> | null }>({ type: 'frontend/get_user_data', key: USER_DATA_KEY })
    .then(({ value }) => {
      if (created.edited) return; // the user changed something while this loaded; that save wins
      if (value && !unsynced) publish(created, mergeConfig(DEFAULT_USER_CONFIG, value));
      else if (local) write(hass, user, created.value); // first run on HA user data, or a retry: copy the local settings over
    })
    .catch(() => { /* HA without frontend user data: keep the local copy */ });
  return created;
}

export function useCardSettings(hass: Hass) {
  const store = storeFor(hass);
  const value = useSyncExternalStore(
    (notify) => { store.listeners.add(notify); return () => store.listeners.delete(notify); },
    () => store.value,
  );
  const update = (patch: Patch) => {
    const changes = typeof patch === 'function' ? patch(store.value) : patch;
    store.edited = true;
    publish(store, mergeConfig(DEFAULT_USER_CONFIG, mergeDelta(store.value, changes)));
    clearTimeout(store.timer);
    store.timer = setTimeout(() => write(hass, hass.user?.id ?? 'local', store.value), 400);
  };
  return [value, update] as const;
}

// Tests only.
export function resetCardSettings() { stores.clear(); }
