/**
 * The low and high a sensor took in a `history/history_during_period` answer (minimal response), for the
 * standard dial's fill (`ui/BandDial`). `ids` are alternatives for one reading: the first with history wins.
 */
import { spanOf } from '../ui/BandDial';

export type HistoryAnswer = Record<string, { s?: string; state?: string }[]>;

export function spanIn(res: HistoryAnswer | null | undefined, ids: readonly string[]): [number, number] | null {
  const id = ids.find((i) => res?.[i]?.length);
  if (!res || !id) return null;
  return spanOf(res[id].map((e) => {
    const v = parseFloat(String(e.s ?? e.state ?? ''));
    return Number.isFinite(v) ? v : null;
  }));
}
