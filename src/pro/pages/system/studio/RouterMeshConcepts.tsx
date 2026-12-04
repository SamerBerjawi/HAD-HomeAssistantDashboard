/**
 * TP-Link router, batch 4: "Mesh" and "Who came and went", three concepts each. Mesh: every unit
 * (main router and satellites), its model, how it reaches its parent (wired, or wireless with 1 to 3
 * bars), whether it's connected and how many devices use it. Who came and went: each device's
 * online / offline changes and first sighting, from Home Assistant's recorder (nothing new is
 * stored), over the page's window up to a week.
 */
import { useState } from 'react';
import { Button } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Calendar03Icon, EthernetPortIcon, HierarchyIcon, Login01Icon, Logout01Icon, Router01Icon, Router02Icon, SignalFull01Icon, SignalLow01Icon, SignalMedium01Icon, UserAdd01Icon, Activity01Icon, ArrowDown01Icon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import { routerEvents, type MeshNode, type RouterClient, type RouterEvent, type RouterModel } from '../../../lib/network/router';
import { Card, NoHistory, StatusChip, TONE_COLOR } from '../systemKit';
import { Row } from './storageKit';
import { ClientSheet, clock, useClientSheet } from './routerKit';
import type { RouterView } from './routerSamples';

// ── Mesh ─────────────────────────────────────────────────────────────────

const used = (r: RouterModel, n: MeshNode) => n.clients ?? r.clients.filter((c) => c.online && c.ap === n.name).length;
const uplink = (n: MeshNode) => (n.main ? 'Internet' : n.connection.toLowerCase().includes('wire') && !n.connection.toLowerCase().includes('wireless') ? 'Wired' : 'Wireless');
const BARS: Record<number, IconSvgElement> = { 1: SignalLow01Icon, 2: SignalMedium01Icon, 3: SignalFull01Icon };
const barTone = (b: number | null) => (b == null ? 'success' : b >= 2 ? 'success' : 'warning');

function Uplink({ n }: { n: MeshNode }) {
  if (n.main) return null;
  if (!n.connected) return <span className="text-[12px] text-[var(--danger)]">Disconnected</span>;
  if (uplink(n) === 'Wired') return <span className="inline-flex items-center gap-1 text-[12px] text-muted"><HugeiconsIcon icon={EthernetPortIcon} size={13} />Wired</span>;
  return (
    <span className="inline-flex items-center gap-1 text-[12px] font-medium" style={{ color: TONE_COLOR[barTone(n.bars)] }}>
      <HugeiconsIcon icon={BARS[n.bars ?? 3] ?? SignalFull01Icon} size={13} />
      {n.bars === 1 ? 'Weak link' : 'Wireless'}
    </span>
  );
}

function Unit({ r, n, big }: { r: RouterModel; n: MeshNode; big?: boolean }) {
  const tone = !n.connected ? 'danger' : barTone(n.bars);
  return (
    <div className={cn('pro-soft flex min-w-0 flex-col items-center gap-1.5 rounded-[22px] px-4 py-3 text-center', big ? 'w-[220px]' : 'w-[170px]', !n.connected && 'opacity-70')}>
      <span className="relative grid size-12 place-items-center rounded-2xl bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
        <HugeiconsIcon icon={n.main ? Router01Icon : Router02Icon} size={24} className="opacity-70" />
        <span className="absolute top-1.5 right-1.5 size-2 rounded-full" style={{ background: TONE_COLOR[tone] }} />
      </span>
      <span className="max-w-full truncate text-[15px] font-semibold">{n.name}</span>
      <span className="max-w-full truncate text-[12px] text-muted">{[n.model, n.main ? 'main' : 'satellite'].filter(Boolean).join(' · ')}</span>
      <span className="text-[13px] font-medium tabular-nums">{n.connected ? `${used(r, n)} devices` : '—'}</span>
      <Uplink n={n} />
    </div>
  );
}
const loneNote = <p className="text-[13px] text-muted">No satellites: your router is the only unit in the mesh.</p>;

export function MeshTree({ r: v }: { r: RouterView }) {
  const r = v.r;
  const main = r.mesh.find((n) => n.main) ?? r.mesh[0];
  const rest = r.mesh.filter((n) => n !== main);
  if (!main) return null;
  return (
    <Card title="Mesh" icon={HierarchyIcon} aside={<span className="text-[13px] text-muted">{r.mesh.length} units</span>}>
      <div className="flex flex-col items-center">
        <Unit r={r} n={main} big />
        {rest.length ? (
          <>
            <span className="h-5 w-0.5 bg-[color-mix(in_oklab,var(--foreground)_18%,transparent)]" />
            <div className="relative flex flex-wrap justify-center gap-4 pt-5">
              <span className="absolute top-0 right-[85px] left-[85px] h-0.5 bg-[color-mix(in_oklab,var(--foreground)_18%,transparent)]" />
              {rest.map((n) => (
                <div key={n.entityId} className="relative flex flex-col items-center">
                  <span className={cn('absolute -top-5 h-5 w-0.5', n.connected ? 'bg-[color-mix(in_oklab,var(--foreground)_18%,transparent)]' : 'border-l-2 border-dashed border-[var(--danger)]')} />
                  <Unit r={r} n={n} />
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="mt-3">{loneNote}</div>
        )}
      </div>
    </Card>
  );
}

export function MeshCards({ r: v }: { r: RouterView }) {
  const r = v.r;
  return (
    <div className="grid gap-3 @[700px]:grid-cols-2 @[1100px]:grid-cols-3">
      {r.mesh.map((n) => (
        <Card key={n.entityId} title={n.name} icon={n.main ? Router01Icon : Router02Icon} aside={<StatusChip tone={n.connected ? barTone(n.bars) : 'danger'}>{n.connected ? (n.main ? 'Main router' : 'Connected') : 'Disconnected'}</StatusChip>}>
          <div className="flex flex-col">
            {n.model ? <Row label="Model">{n.model}</Row> : null}
            <Row label="Devices">{n.connected ? used(r, n) : '—'}</Row>
            {!n.main ? (
              <Row label="Link to the main router">
                <Uplink n={n} />
              </Row>
            ) : null}
            {n.ip ? <Row label="Address">{n.ip}</Row> : null}
          </div>
        </Card>
      ))}
      {r.mesh.length === 1 ? <Card>{loneNote}</Card> : null}
    </div>
  );
}

export function MeshList({ r: v }: { r: RouterView }) {
  const r = v.r;
  const most = Math.max(1, ...r.mesh.map((n) => used(r, n)));
  return (
    <Card title="Mesh" icon={HierarchyIcon}>
      <ul className="flex flex-col">
        {r.mesh.map((n) => (
          <li key={n.entityId} className="flex items-center gap-3 border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] py-2.5 first:border-t-0">
            <span className="pro-soft grid size-9 shrink-0 place-items-center rounded-full">
              <HugeiconsIcon icon={n.main ? Router01Icon : Router02Icon} size={16} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-medium">{n.name}</span>
              <span className="block truncate text-[12px] text-muted">{[n.model, n.main ? 'main router' : 'satellite'].filter(Boolean).join(' · ')}</span>
            </span>
            <span className="hidden w-32 @[560px]:block">
              <span className="block h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]">
                <span className="block h-full rounded-full bg-[var(--accent)]" style={{ width: `${(used(r, n) / most) * 100}%` }} />
              </span>
            </span>
            <span className="w-16 text-right text-[13px] font-semibold tabular-nums">{n.connected ? used(r, n) : '—'}</span>
            <span className="w-24 text-right">
              <Uplink n={n} />
            </span>
          </li>
        ))}
      </ul>
      {r.mesh.length === 1 ? loneNote : null}
    </Card>
  );
}

// ── Who came and went ────────────────────────────────────────────────────

const KIND: Record<RouterEvent['kind'], { icon: IconSvgElement; word: string; color: string }> = {
  joined: { icon: UserAdd01Icon, word: 'joined for the first time', color: 'var(--accent)' },
  online: { icon: Login01Icon, word: 'came online', color: 'var(--success)' },
  offline: { icon: Logout01Icon, word: 'went offline', color: 'var(--muted)' }
};
const dayOf = (t: number) => new Date(t).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' });
const events = (v: RouterView) => (v.presence ? routerEvents(v.presence.spans, v.r.clients, v.presence.start) : []);
export const windowWords = (v: RouterView) => (v.presence ? `last ${Math.round((v.presence.end - v.presence.start) / 3600_000) >= 48 ? `${Math.round((v.presence.end - v.presence.start) / 86400_000)} days` : `${Math.round((v.presence.end - v.presence.start) / 3600_000)} h`}` : '');

function EventRow({ e, onOpen }: { e: RouterEvent; onOpen: () => void }) {
  const k = KIND[e.kind];
  return (
    <li>
      <Button variant="ghost" className="h-auto w-full justify-start gap-3 rounded-2xl px-1 py-2 text-left" onPress={onOpen} aria-label={`${e.name} ${k.word}, details`}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full" style={{ background: `color-mix(in oklab, ${k.color} 16%, transparent)`, color: k.color }}>
          <HugeiconsIcon icon={k.icon} size={15} />
        </span>
        <span className="min-w-0 flex-1 truncate text-[14px]">
          <span className="font-medium">{e.name}</span> <span className="text-muted">{k.word}</span>
        </span>
        <span className="shrink-0 font-mono text-[12px] text-muted tabular-nums">{clock(e.t)}</span>
      </Button>
    </li>
  );
}

export function ActivityTimeline({ r: v }: { r: RouterView }) {
  const sheet = useClientSheet();
  const [all, setAll] = useState(false);
  const list = events(v);
  const shown = all ? list : list.slice(0, 30);
  const days = [...new Set(shown.map((e) => dayOf(e.t)))];
  const open = (id: string) => sheet.setOpen(v.r.clients.find((c) => c.entityId === id) ?? null);
  return (
    <Card title="Who came and went" icon={Activity01Icon} aside={<span className="text-[13px] text-muted">{windowWords(v)}</span>}>
      {!v.presence ? (
        <NoHistory loading={v.loading} />
      ) : list.length ? (
        <>
          {days.map((d) => (
            <div key={d} className="flex flex-col">
              <p className="flex items-center gap-1.5 pt-1 text-[12px] font-semibold text-muted">
                <HugeiconsIcon icon={Calendar03Icon} size={13} />
                {d}
              </p>
              <ul className="flex flex-col">
                {shown
                  .filter((e) => dayOf(e.t) === d)
                  .map((e) => (
                    <EventRow key={`${e.entityId}-${e.kind}-${e.t}`} e={e} onOpen={() => open(e.entityId)} />
                  ))}
              </ul>
            </div>
          ))}
          {list.length > shown.length ? (
            <Button size="sm" variant="tertiary" className="gap-1.5 self-start rounded-full" onPress={() => setAll(true)}>
              <HugeiconsIcon icon={ArrowDown01Icon} size={14} />
              Show all {list.length}
            </Button>
          ) : null}
        </>
      ) : (
        <p className="text-[13px] text-muted">Nobody came or went in this window.</p>
      )}
      <ClientSheet v={v} c={sheet.open} onClose={sheet.close} />
    </Card>
  );
}

type Presence = NonNullable<RouterView['presence']>;

/** One device's lane across the window, green while it was online. */
export function Lane({ p, c }: { p: Presence; c: RouterClient }) {
  const len = p.end - p.start;
  const on = (p.spans[c.entityId] ?? []).filter((s) => s.on);
  return (
    <span className="relative h-3.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]" role="img" aria-label={`${c.name}: online ${Math.round((on.reduce((t, s) => t + s.to - s.from, 0) / len) * 100)}% of the window`}>
      {on.map((s) => (
        <span key={s.from} className="absolute inset-y-0 rounded-full bg-[var(--success)]" style={{ left: `${((s.from - p.start) / len) * 100}%`, width: `${Math.max(0.6, ((s.to - s.from) / len) * 100)}%` }} />
      ))}
    </span>
  );
}

/** The lanes' time axis: five ticks, days when the window is over two days. */
export function LaneTicks({ p }: { p: Presence }) {
  const len = p.end - p.start;
  return (
    <span className="flex justify-between font-mono text-[11px] text-muted tabular-nums">
      {[0, 0.25, 0.5, 0.75, 1].map((f) => p.start + f * len).map((t) => (
        <span key={t}>{len > 2 * 86400_000 ? new Date(t).toLocaleDateString([], { weekday: 'short' }) : clock(t)}</span>
      ))}
    </span>
  );
}

/** A lane per device across the window, green while it was online; each opens its sheet. */
function LaneRows({ v, onOpen }: { v: RouterView; onOpen: (c: RouterClient) => void }) {
  const p = v.presence!;
  const rows = v.r.clients.filter((c) => p.spans[c.entityId]?.length);
  return (
    <div className="flex flex-col gap-1">
      {rows.map((c) => (
        <Button key={c.entityId} variant="ghost" className="grid h-auto w-full grid-cols-[110px_1fr] items-center gap-3 rounded-xl px-1 py-1 text-left @[560px]:grid-cols-[170px_1fr]" onPress={() => onOpen(c)} aria-label={`${c.name}, details`}>
          <span className="truncate text-[13px] font-medium">{c.name}</span>
          <Lane p={p} c={c} />
        </Button>
      ))}
      <div className="grid grid-cols-[110px_1fr] gap-3 px-1 @[560px]:grid-cols-[170px_1fr]">
        <span />
        <LaneTicks p={p} />
      </div>
    </div>
  );
}

export function ActivityLanes({ r: v }: { r: RouterView }) {
  const sheet = useClientSheet();
  return (
    <Card title="Who was online" icon={Activity01Icon} aside={<span className="text-[13px] text-muted">{windowWords(v)}</span>}>
      {v.presence ? <LaneRows v={v} onOpen={sheet.setOpen} /> : <NoHistory loading={v.loading} />}
      <ClientSheet v={v} c={sheet.open} onClose={sheet.close} />
    </Card>
  );
}

/** Four tiles over the window: new devices, came online, went offline, most restless. */
export function DigestTiles({ v }: { v: RouterView }) {
  const list = events(v);
  const count = (k: RouterEvent['kind']) => list.filter((e) => e.kind === k).length;
  const changes = new Map<string, number>();
  for (const e of list) if (e.kind !== 'joined') changes.set(e.entityId, (changes.get(e.entityId) ?? 0) + 1);
  const restless = [...changes.entries()].sort((a, b) => b[1] - a[1])[0];
  const restlessName = restless ? v.r.clients.find((c) => c.entityId === restless[0])?.name : '';
  const tiles: { icon: IconSvgElement; label: string; value: string; sub?: string; color: string }[] = [
    { icon: UserAdd01Icon, label: 'New devices', value: String(count('joined')), color: 'var(--accent)' },
    { icon: Login01Icon, label: 'Came online', value: String(count('online')), color: 'var(--success)' },
    { icon: Logout01Icon, label: 'Went offline', value: String(count('offline')), color: 'var(--muted)' },
    { icon: Activity01Icon, label: 'Most restless', value: restlessName || '—', sub: restless ? `${restless[1]} changes` : undefined, color: 'var(--warning)' }
  ];
  return (
    <div className="grid grid-cols-2 gap-3 @[760px]:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="pro-soft flex min-w-0 flex-col gap-1 rounded-[20px] px-4 py-3">
          <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
            <HugeiconsIcon icon={t.icon} size={14} style={{ color: t.color }} />
            {t.label}
          </span>
          <span className="truncate text-[19px] font-semibold tabular-nums">{t.value}</span>
          {t.sub ? <span className="text-[12px] text-muted">{t.sub}</span> : null}
        </div>
      ))}
    </div>
  );
}

export function ActivityDigest({ r: v }: { r: RouterView }) {
  const sheet = useClientSheet();
  const list = events(v);
  const open = (id: string) => sheet.setOpen(v.r.clients.find((c) => c.entityId === id) ?? null);
  return (
    <Card title="Who came and went" icon={Activity01Icon} aside={<span className="text-[13px] text-muted">{windowWords(v)}</span>}>
      {!v.presence ? (
        <NoHistory loading={v.loading} />
      ) : (
        <>
          <DigestTiles v={v} />
          {list.filter((e) => e.kind === 'joined').length ? (
            <div className="flex flex-col">
              <p className="pt-1 text-[12px] font-semibold text-muted">First seen</p>
              <ul>
                {list
                  .filter((e) => e.kind === 'joined')
                  .map((e) => (
                    <EventRow key={`j-${e.entityId}`} e={e} onOpen={() => open(e.entityId)} />
                  ))}
              </ul>
            </div>
          ) : null}
          <div className="flex flex-col">
            <p className="pt-1 text-[12px] font-semibold text-muted">Latest</p>
            <ul>
              {list
                .filter((e) => e.kind !== 'joined')
                .slice(0, 8)
                .map((e) => (
                  <EventRow key={`${e.entityId}-${e.t}`} e={e} onOpen={() => open(e.entityId)} />
                ))}
            </ul>
          </div>
        </>
      )}
      <ClientSheet v={v} c={sheet.open} onClose={sheet.close} />
    </Card>
  );
}
