/**
 * Shared by the AdGuard Home and speed test concepts (batches 5 and 6): number formats, the
 * bufferbloat grade bands, the asked-first AdGuard switches and the asked-first Run a test button.
 */
import { useState } from 'react';
import { Button } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { PlayIcon, Shield01Icon, NoteIcon } from '@hugeicons/core-free-icons';
import type { Toggle } from '../../../lib/network/router';
import type { SpeedTestModel } from '../../../lib/network/network';
import { Confirm, type Ask } from '../pageStates';
import type { Tone } from '../systemKit';
import type { AdGuardView, SpeedView } from './netSamples';

export const count = (v: number | null) => (v == null ? '—' : Math.round(v).toLocaleString());
export const ms = (v: number | null) => (v == null ? '—' : `${v.toFixed(v < 10 ? 1 : 0)} ms`);
export const mbps = (v: number | null, unit = 'Mbit/s') => (v == null ? '—' : `${v.toFixed(v < 100 ? 1 : 0)} ${unit}`);
export const ago = (t: number | null) => {
  if (t == null) return '';
  const h = Math.round((Date.now() - t) / 3600_000);
  return h < 1 ? 'less than an hour ago' : h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
};

/** The integration's own bands for the extra ping under load (ms above idle). */
export const GRADES: { grade: string; upTo: number; tone: Tone; words: string }[] = [
  { grade: 'A+', upTo: 5, tone: 'success', words: 'No lag under load' },
  { grade: 'A', upTo: 30, tone: 'success', words: 'Smooth calls and games' },
  { grade: 'B', upTo: 60, tone: 'success', words: 'Fine for most uses' },
  { grade: 'C', upTo: 120, tone: 'warning', words: 'Calls stutter under load' },
  { grade: 'D', upTo: 300, tone: 'warning', words: 'Lag while the line is busy' },
  { grade: 'E', upTo: 600, tone: 'danger', words: 'Heavy lag under load' },
  { grade: 'F', upTo: Infinity, tone: 'danger', words: 'Unusable under load' }
];
export const gradeOf = (g: string) => GRADES.find((x) => x.grade === g.trim().toUpperCase()) ?? null;
export const planTone = (pct: number): Tone => (pct >= 80 ? 'success' : pct >= 50 ? 'warning' : 'danger');
export const planWords = (pct: number) => (pct >= 80 ? 'As promised' : pct >= 50 ? 'Below plan' : 'Far below plan');
/** The plan speed the integration was given, back from the measured speed and its share. */
export const planSpeed = (speed: number | null, pct: number | null) => (speed != null && pct != null && pct > 0 ? speed / (pct / 100) : null);
export const hasBloat = (s: SpeedTestModel) => !!s.grade || s.pingDown != null || s.pingUp != null || s.jitterDown != null;

/**
 * AdGuard's switches, asking first where it matters: protection off lets every request through,
 * query log off stops every AdGuard sensor in Home Assistant.
 */
export function useAdGuardToggle(a: AdGuardView) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const toggle = (t: Toggle, on: boolean) => {
    if (on) return a.act.toggle(t.entityId, true);
    if (t.key === 'protection') return setAsk({ id: t.entityId, title: 'Turn AdGuard protection off?', body: 'Every device’s DNS goes through unfiltered: ads, trackers and the threat filters stop until you turn it back on.', label: 'Turn off', icon: Shield01Icon, danger: true });
    if (t.key === 'query_log') return setAsk({ id: t.entityId, title: 'Turn the query log off?', body: 'AdGuard stops counting, so every AdGuard sensor in Home Assistant stops updating and this page freezes until it is back on.', label: 'Turn off', icon: NoteIcon, danger: true });
    a.act.toggle(t.entityId, false);
  };
  const dialog = <Confirm ask={ask} onClose={() => setAsk(null)} onConfirm={(x) => a.act.toggle(x.id, false)} page="network" />;
  return { toggle, dialog };
}

/** Run a test, asked first: it fills the line for about half a minute. */
export function RunTest({ s, label = 'Run a test' }: { s: SpeedView; label?: string }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  if (!s.s.run) return null;
  return (
    <>
      <Button size="sm" variant="secondary" className="gap-1.5 rounded-full" onPress={() => setAsk({ id: 'run', title: 'Run a speed test?', body: 'It fills your internet line for about half a minute, so calls, games and streams may stutter meanwhile.', label: 'Run', icon: PlayIcon })}>
        <HugeiconsIcon icon={PlayIcon} size={15} />
        {label}
      </Button>
      <Confirm ask={ask} onClose={() => setAsk(null)} onConfirm={() => s.act.run()} page="network" />
    </>
  );
}
