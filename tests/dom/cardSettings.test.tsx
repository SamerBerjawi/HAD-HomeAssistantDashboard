// @vitest-environment jsdom
import './setup';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetCardSettings, useCardSettings, USER_DATA_KEY } from '../../packages/lovelace-cards/pro/settings';
import type { Hass } from '../../packages/lovelace-cards/pro/runtime';

const local = 'ahc.pro.preferences.u1';
function hassWith(stored: unknown, fail = false) {
  const calls: Record<string, unknown>[] = [];
  const hass = {
    states: {}, user: { id: 'u1' },
    callWS: vi.fn(async (m: Record<string, unknown>) => {
      calls.push(m);
      if (fail) throw Error('unknown command');
      return m.type === 'frontend/get_user_data' ? { value: stored } : null;
    }),
  } as unknown as Hass;
  return { hass, calls };
}
const sets = (calls: Record<string, unknown>[]) => calls.filter((c) => c.type === 'frontend/set_user_data');

afterEach(() => { resetCardSettings(); localStorage.clear(); vi.useRealTimers(); });

describe('card settings in HA user data', () => {
  it('loads what HA has stored for the user', async () => {
    const { hass } = hassWith({ preferences: { clockFormat: '12h' } });
    const { result } = renderHook(() => useCardSettings(hass));
    await waitFor(() => expect(result.current[0].preferences?.clockFormat).toBe('12h'));
  });

  it('copies old localStorage settings to HA once, including the pre-AHC key', async () => {
    localStorage.setItem('atc.pro.preferences.u1', JSON.stringify({ preferences: { clockFormat: '12h' } }));
    const { hass, calls } = hassWith(null);
    const { result } = renderHook(() => useCardSettings(hass));
    expect(result.current[0].preferences?.clockFormat).toBe('12h');
    await waitFor(() => expect(sets(calls)).toHaveLength(1));
    expect(sets(calls)[0]).toMatchObject({ key: USER_DATA_KEY, value: { preferences: { clockFormat: '12h' } } });
  });

  it('shares one value across cards and saves a burst of changes once', async () => {
    vi.useFakeTimers();
    const { hass, calls } = hassWith(null);
    const a = renderHook(() => useCardSettings(hass));
    const b = renderHook(() => useCardSettings(hass));
    act(() => { a.result.current[1]({ preferences: { clockFormat: '12h' } }); a.result.current[1]({ preferences: { clockFormat: '24h' } }); });
    expect(b.result.current[0]).toBe(a.result.current[0]);
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    expect(sets(calls)).toHaveLength(1);
  });

  it('keeps working from localStorage when HA rejects user data', async () => {
    vi.useFakeTimers();
    const { hass } = hassWith(null, true);
    const { result } = renderHook(() => useCardSettings(hass));
    act(() => result.current[1]({ preferences: { clockFormat: '12h' } }));
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    expect(JSON.parse(localStorage.getItem(local)!).preferences.clockFormat).toBe('12h');
    expect(localStorage.getItem(local + '.unsynced')).toBe('1');
  });
});
