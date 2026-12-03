import { afterEach, describe, expect, it } from 'vitest';
import { confirmGarage, lockNeedingCode, opensGarage, usePrompt, withLockCode } from '@/pro/lib/actionGuard';

const states: Record<string, { state: string; attributes: Record<string, unknown> }> = {
  'lock.front': { state: 'locked', attributes: { friendly_name: 'Front door', code_format: '^\\d{4,6}$' } },
  'lock.shed': { state: 'locked', attributes: { friendly_name: 'Shed' } },
  'cover.garage': { state: 'closed', attributes: { friendly_name: 'Garage', device_class: 'garage' } },
  'cover.blind': { state: 'closed', attributes: { device_class: 'blind' } }
};
const stateOf = (id: string) => states[id];

afterEach(() => usePrompt.setState({ request: null, answer: () => {}, mounted: 0 }));

describe('action guard', () => {
  it('asks for a PIN only for locks that have a code format', () => {
    expect(lockNeedingCode('lock', 'unlock', {}, ['lock.front'], stateOf)).toEqual({ title: 'Enter the code to unlock Front door', numeric: true });
    expect(lockNeedingCode('lock', 'unlock', {}, ['lock.shed'], stateOf)).toBeNull();
    expect(lockNeedingCode('lock', 'unlock', { code: '1234' }, ['lock.front'], stateOf)).toBeNull();
    expect(lockNeedingCode('light', 'turn_on', {}, ['lock.front'], stateOf)).toBeNull();
  });

  it('adds the PIN, cancels on no answer, and passes through when no prompt is on screen', async () => {
    expect(await withLockCode('lock', 'unlock', {}, ['lock.front'], stateOf)).toEqual({});
    usePrompt.setState({ mounted: 1 });
    const pending = withLockCode('lock', 'unlock', {}, ['lock.front'], stateOf);
    expect(usePrompt.getState().request).toEqual({ kind: 'code', title: 'Enter the code to unlock Front door', numeric: true });
    usePrompt.getState().answer('2468');
    expect(await pending).toEqual({ code: '2468' });
    const cancelled = withLockCode('lock', 'unlock', {}, ['lock.front'], stateOf);
    usePrompt.getState().answer(null);
    expect(await cancelled).toBeNull();
  });

  it('confirms before a garage door or gate opens, not before it closes or for blinds', async () => {
    expect(opensGarage('cover', 'open_cover', ['cover.garage'], stateOf)).toBe('Garage');
    expect(opensGarage('cover', 'toggle', ['cover.garage'], stateOf)).toBe('Garage');
    expect(opensGarage('cover', 'close_cover', ['cover.garage'], stateOf)).toBeNull();
    expect(opensGarage('cover', 'open_cover', ['cover.blind'], stateOf)).toBeNull();
    usePrompt.setState({ mounted: 1 });
    const asked = confirmGarage('cover', 'open_cover', ['cover.garage'], stateOf);
    expect(usePrompt.getState().request).toMatchObject({ kind: 'confirm', title: 'Open Garage?' });
    usePrompt.getState().answer(null);
    expect(await asked).toBe(false);
  });
});
