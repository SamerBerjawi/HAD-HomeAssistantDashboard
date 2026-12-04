/**
 * Asks before actions that need a person: a lock's PIN when HA wants one (`code_format`), and a
 * confirmation before a garage door or gate opens from a one-tap tile. One `ActionPrompt` on the
 * screen answers; without one (tests, a headless run) calls go out unchanged, as before.
 */
import { create } from 'zustand';

type State = { attributes?: Record<string, unknown>; state?: string } | undefined;
type StateOf = (entityId: string) => State;
export type PromptRequest = { kind: 'code'; title: string; numeric: boolean } | { kind: 'confirm'; title: string; body: string; confirm: string };

export const usePrompt = create<{ request: PromptRequest | null; answer: (value: string | boolean | null) => void; mounted: number }>(() => ({ request: null, answer: () => {}, mounted: 0 }));

function ask(request: PromptRequest): Promise<string | boolean | null> {
  if (usePrompt.getState().mounted === 0) return Promise.resolve(request.kind === 'confirm' ? true : null);
  // A new question replaces one still open; that one counts as cancelled.
  usePrompt.getState().answer(null);
  return new Promise((resolve) => {
    usePrompt.setState({
      request,
      answer: (value) => {
        usePrompt.setState({ request: null, answer: () => {} });
        resolve(value);
      }
    });
  });
}

const LOCK_SERVICES = new Set(['lock', 'unlock', 'open']);
const nameOf = (id: string, s: State) => String(s?.attributes?.friendly_name ?? id);

/** The lock that needs a PIN for this call, if any. */
export function lockNeedingCode(domain: string, service: string, data: Record<string, unknown>, ids: readonly string[], stateOf: StateOf): { title: string; numeric: boolean } | null {
  if (domain !== 'lock' || !LOCK_SERVICES.has(service) || data.code !== undefined) return null;
  const id = ids.find((x) => typeof stateOf(x)?.attributes?.code_format === 'string');
  if (!id) return null;
  const format = String(stateOf(id)?.attributes?.code_format);
  const verb = service === 'lock' ? 'lock' : service === 'open' ? 'open' : 'unlock';
  return { title: `Enter the code to ${verb} ${ids.length > 1 ? 'the locks' : nameOf(id, stateOf(id))}`, numeric: /\\d|\[0-9\]/.test(format) };
}

/** The service data with the lock's PIN added; null when the person cancelled. */
export async function withLockCode(domain: string, service: string, data: Record<string, unknown>, ids: readonly string[], stateOf: StateOf): Promise<Record<string, unknown> | null> {
  const need = lockNeedingCode(domain, service, data, ids, stateOf);
  if (!need) return data;
  if (usePrompt.getState().mounted === 0) return data;
  const code = await ask({ kind: 'code', ...need });
  return typeof code === 'string' && code ? { ...data, code } : null;
}

/** Whether this call opens a garage door or gate. */
export function opensGarage(domain: string, service: string, ids: readonly string[], stateOf: StateOf): string | null {
  if (domain !== 'cover' || !(service === 'open_cover' || service === 'toggle')) return null;
  const id = ids.find((x) => {
    const s = stateOf(x);
    const cls = s?.attributes?.device_class;
    return (cls === 'garage' || cls === 'gate') && (service === 'open_cover' || s?.state === 'closed' || s?.state === 'closing');
  });
  return id ? nameOf(id, stateOf(id)) : null;
}

/** Asks before a tile opens a garage door or gate; true when it may go ahead. */
export async function confirmGarage(domain: string, service: string, ids: readonly string[], stateOf: StateOf): Promise<boolean> {
  const name = opensGarage(domain, service, ids, stateOf);
  if (!name) return true;
  return (await ask({ kind: 'confirm', title: `Open ${name}?`, body: 'It opens to the outside.', confirm: 'Open' })) === true;
}
