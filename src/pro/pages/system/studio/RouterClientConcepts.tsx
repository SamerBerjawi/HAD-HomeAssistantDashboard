/**
 * TP-Link router, batch 4: "Clients", three concepts. Every client with its network (home Wi-Fi,
 * guest, IoT, wired), band, signal, address and live speed; offline ones with when they left; who
 * uses the most right now, weak Wi-Fi, blocked and newly seen devices. Any client opens its sheet
 * (details, block, reserve).
 */
import { useMemo, useState } from 'react';
import { Button, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { cn } from '@/lib/utils';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Alert02Icon, ArrowDataTransferVerticalIcon, EthernetPortIcon, HomeWifiIcon, IdeaIcon, SecurityLockIcon, UserAdd01Icon, UserGroupIcon, UserLock01Icon, WifiOff01Icon } from '@hugeicons/core-free-icons';
import type { ClientNet, RouterClient, RouterModel } from '../../../lib/network/router';
import { Card, NoHistory } from '../systemKit';
import { DigestTiles, Lane, LaneTicks, windowWords } from './RouterMeshConcepts';
import { ago, ClientRow, ClientSheet, couldMove, NET_COLOR, NET_ICON, NET_WORD, NetChip, rate, Signal, TrafficNow, useClientSheet, weak } from './routerKit';
import type { RouterView } from './routerSamples';

const NETS: ClientNet[] = ['main', 'guest', 'iot', 'wired'];
const total = (c: RouterClient) => (c.down ?? 0) + (c.up ?? 0);
const top = (r: RouterModel, n = 5) => r.clients.filter((c) => c.online && total(c) > 0).sort((a, b) => total(b) - total(a)).slice(0, n);
const isNew = (c: RouterClient) => c.firstSeen != null && Date.now() - c.firstSeen < 7 * 86400_000;
const netOf = (c: RouterClient): ClientNet => (c.net === 'unknown' ? 'main' : c.net);

/** The share of online devices on each network, as one bar with its legend. */
function Spread({ r }: { r: RouterModel }) {
  const on = r.clients.filter((c) => c.online);
  const parts = NETS.map((n) => ({ n, k: on.filter((c) => netOf(c) === n).length })).filter((p) => p.k);
  if (!on.length) return null;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full" role="img" aria-label={parts.map((p) => `${NET_WORD[p.n]} ${p.k}`).join(', ')}>
        {parts.map((p) => (
          <span key={p.n} style={{ width: `${(p.k / on.length) * 100}%`, background: NET_COLOR[p.n] }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
        {parts.map((p) => (
          <span key={p.n} className="flex items-center gap-1.5">
            <HugeiconsIcon icon={NET_ICON[p.n]} size={13} style={{ color: NET_COLOR[p.n] }} />
            <span className="text-muted">{NET_WORD[p.n]}</span>
            <span className="font-semibold tabular-nums">{p.k}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// ── A · List ─────────────────────────────────────────────────────────────

type Filter = 'all' | ClientNet | 'offline';
export function ClientsList({ r: v }: { r: RouterView }) {
  const r = v.r;
  const sheet = useClientSheet();
  const [filter, setFilter] = useState<Filter>('all');
  const options = useMemo(() => {
    const on = r.clients.filter((c) => c.online);
    const opts: { id: Filter; text: string; icon: IconSvgElement }[] = [{ id: 'all', text: `All ${on.length}`, icon: UserGroupIcon }];
    for (const n of NETS) {
      const k = on.filter((c) => netOf(c) === n).length;
      if (k) opts.push({ id: n, text: `${NET_WORD[n]} ${k}`, icon: NET_ICON[n] });
    }
    const off = r.clients.length - on.length;
    if (off) opts.push({ id: 'offline', text: `Offline ${off}`, icon: WifiOff01Icon });
    return opts;
  }, [r.clients]);
  const list = r.clients.filter((c) => (filter === 'all' ? c.online : filter === 'offline' ? !c.online : c.online && netOf(c) === filter));
  return (
    <Card title="Clients" icon={UserGroupIcon} aside={<TrafficNow r={r} className="text-muted" />}>
      <Spread r={r} />
      <ToggleButtonGroup
        aria-label="Show"
        size="sm"
        selectionMode="single"
        disallowEmptySelection
        className="flex-wrap"
        selectedKeys={new Set([filter])}
        onSelectionChange={(k) => {
          const f = [...k][0];
          if (f) setFilter(f as Filter);
        }}
      >
        {options.map((o) => (
          <ToggleButton key={o.id} id={o.id} className="gap-1.5 text-xs">
            <HugeiconsIcon icon={o.icon} size={14} />
            {o.text}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <ul className="max-h-[520px] overflow-y-auto [scrollbar-width:thin]">
        {list.map((c) => (
          <ClientRow
            key={c.entityId}
            c={c}
            onOpen={sheet.setOpen}
            meta={
              <span className="flex shrink-0 items-center gap-3">
                {c.online && total(c) > 0 ? <span className="hidden font-mono text-[12px] text-muted tabular-nums @[560px]:inline">{rate(c.down)} ↓</span> : null}
                {c.online ? <Signal dbm={c.signal} /> : null}
              </span>
            }
          />
        ))}
      </ul>
      <ClientSheet v={v} c={sheet.open} onClose={sheet.close} />
    </Card>
  );
}

// ── B · Attention first ──────────────────────────────────────────────────

/** B · Attention first; `all={false}` leaves the full list out (the live page shows it with who came and went). */
export function ClientsAttention({ r: v, all = true }: { r: RouterView; all?: boolean }) {
  const r = v.r;
  const sheet = useClientSheet();
  const busy = top(r);
  const peak = Math.max(1, ...busy.map(total));
  const poor = r.clients.filter((c) => weak(c) || couldMove(c));
  const flagged = r.clients.filter((c) => c.blocked || isNew(c));
  const on = r.clients.filter((c) => c.online);
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 @[860px]:grid-cols-3">
        <Card title="Using the most now" icon={ArrowDataTransferVerticalIcon}>
          {busy.length ? (
            <ul className="flex flex-col gap-2.5">
              {busy.map((c) => (
                <li key={c.entityId} className="flex flex-col gap-1">
                  <span className="flex items-baseline justify-between gap-2 text-[14px]">
                    <span className="truncate font-medium">{c.name}</span>
                    <span className="shrink-0 font-mono text-[12px] tabular-nums">{rate(total(c))}</span>
                  </span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]">
                    <span className="block h-full rounded-full" style={{ width: `${(total(c) / peak) * 100}%`, background: NET_COLOR[netOf(c)] }} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-muted">Your router doesn’t report per-device speeds.</p>
          )}
        </Card>
        <Card title="Weak Wi-Fi" icon={Alert02Icon} aside={<span className="text-[13px] text-muted">{poor.length || 'none'}</span>}>
          {poor.length ? (
            <ul className="flex flex-col">
              {poor.map((c) => (
                <ClientRow key={c.entityId} c={c} onOpen={sheet.setOpen} meta={<span className="flex shrink-0 flex-col items-end gap-0.5">{weak(c) ? <Signal dbm={c.signal} /> : <span className="text-[12px] text-muted">could use 5 GHz</span>}</span>} />
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-muted">Every Wi-Fi device has a good signal.</p>
          )}
        </Card>
        <Card title="New and blocked" icon={UserAdd01Icon}>
          {flagged.length ? (
            <ul className="flex flex-col">
              {flagged.map((c) => (
                <ClientRow
                  key={c.entityId}
                  c={c}
                  onOpen={sheet.setOpen}
                  meta={
                    <span className="flex shrink-0 items-center gap-1 text-[12px] font-medium" style={{ color: c.blocked ? 'var(--danger)' : 'var(--accent)' }}>
                      <HugeiconsIcon icon={c.blocked ? SecurityLockIcon : UserAdd01Icon} size={13} />
                      {c.blocked ? 'Blocked' : `new ${ago(c.firstSeen!)}`}
                    </span>
                  }
                />
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-muted">No new devices this week and nothing blocked.</p>
          )}
        </Card>
      </div>
      {all ? (
      <Card title={`All clients · ${on.length} online`} icon={UserGroupIcon} aside={<TrafficNow r={r} className="text-muted" />}>
        <Spread r={r} />
        <ul className="grid gap-x-6 @[860px]:grid-cols-2">
          {[...on, ...r.clients.filter((c) => !c.online)].map((c) => (
            <ClientRow key={c.entityId} c={c} onOpen={sheet.setOpen} />
          ))}
        </ul>
      </Card>
      ) : null}
      <ClientSheet v={v} c={sheet.open} onClose={sheet.close} />
    </div>
  );
}

// ── Owner's mix · every client with who came and went ────────────────────

/**
 * The owner's pick (2026-11-28, "combine All clients with Who came and went"): one card with the
 * network spread and the digest tiles, then every device (online first) with its lane across the
 * window, its signal and network. Without history the rows stay, without lanes.
 */
export function ClientsActivity({ r: v }: { r: RouterView }) {
  const r = v.r;
  const p = v.presence;
  const sheet = useClientSheet();
  const on = r.clients.filter((c) => c.online);
  const rows = [...on, ...r.clients.filter((c) => !c.online)];
  const cols = p ? 'grid-cols-1 @[640px]:grid-cols-[220px_1fr_170px]' : 'grid-cols-[minmax(0,1fr)_auto]';
  return (
    <Card title={`All clients · ${on.length} online`} icon={UserGroupIcon} aside={<span className="flex items-center gap-3 text-muted"><TrafficNow r={r} />{p ? <span className="text-[13px]">{windowWords(v)}</span> : null}</span>}>
      <Spread r={r} />
      {p ? <DigestTiles v={v} /> : <NoHistory loading={v.loading} height={64} />}
      <ul className="flex flex-col">
        {rows.map((c) => (
          <li key={c.entityId} className="border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] first:border-t-0">
            <Button variant="ghost" className={`grid h-auto w-full items-center gap-x-4 gap-y-1.5 rounded-2xl px-1 py-2.5 text-left ${cols}`} onPress={() => sheet.setOpen(c)} aria-label={`${c.name}, details`}>
              <span className="flex min-w-0 items-center gap-3">
                <span className={cn('pro-soft grid size-9 shrink-0 place-items-center rounded-full', !c.online && 'opacity-60')}>
                  <HugeiconsIcon icon={c.online ? NET_ICON[c.net] : WifiOff01Icon} size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 truncate text-[15px] font-medium">
                    {c.name}
                    {c.blocked ? <HugeiconsIcon icon={SecurityLockIcon} size={13} className="shrink-0 text-[var(--danger)]" aria-label="Blocked" /> : null}
                    {isNew(c) ? <HugeiconsIcon icon={UserAdd01Icon} size={13} className="shrink-0 text-[var(--accent)]" aria-label="New this week" /> : null}
                  </span>
                  <span className="block truncate font-mono text-[12px] text-muted">{[c.ip, c.online ? '' : ago(c.since)].filter(Boolean).join(' · ') || c.mac}</span>
                </span>
              </span>
              {p ? <Lane p={p} c={c} /> : null}
              <span className="hidden shrink-0 items-center justify-end gap-2 @[640px]:flex">
                {c.online ? <Signal dbm={c.signal} label={false} /> : null}
                <NetChip c={c} />
              </span>
            </Button>
          </li>
        ))}
      </ul>
      {p ? (
        <div className="hidden grid-cols-[220px_1fr_170px] gap-x-4 px-1 @[640px]:grid">
          <span />
          <LaneTicks p={p} />
        </div>
      ) : null}
      <ClientSheet v={v} c={sheet.open} onClose={sheet.close} />
    </Card>
  );
}

// ── C · By network ───────────────────────────────────────────────────────

const NET_CARD: Record<Exclude<ClientNet, 'unknown'>, { title: string; icon: IconSvgElement }> = {
  main: { title: 'Home Wi-Fi', icon: HomeWifiIcon },
  guest: { title: 'Guest Wi-Fi', icon: UserLock01Icon },
  iot: { title: 'IoT', icon: IdeaIcon },
  wired: { title: 'Wired', icon: EthernetPortIcon }
};

export function ClientsByNetwork({ r: v }: { r: RouterView }) {
  const r = v.r;
  const sheet = useClientSheet();
  const off = r.clients.filter((c) => !c.online);
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 @[860px]:grid-cols-2">
        {(['main', 'guest', 'iot', 'wired'] as const).map((n) => {
          const list = r.clients.filter((c) => c.online && netOf(c) === n);
          if (!list.length) return null;
          const sum = list.reduce((t, c) => t + total(c), 0);
          return (
            <Card key={n} title={`${NET_CARD[n].title} · ${list.length}`} icon={NET_CARD[n].icon} aside={sum ? <span className="font-mono text-[12px] text-muted tabular-nums">{rate(sum)}</span> : undefined}>
              <ul className="flex flex-col">
                {list.map((c) => (
                  <ClientRow key={c.entityId} c={c} onOpen={sheet.setOpen} meta={<span className="flex shrink-0 items-center gap-2">{c.band ? <span className="text-[12px] text-muted">{c.band}</span> : null}<Signal dbm={c.signal} label={false} /></span>} />
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
      {off.length ? (
        <Card title={`Offline · ${off.length}`} icon={WifiOff01Icon}>
          <ul className="grid gap-x-6 @[860px]:grid-cols-2">
            {off.map((c) => (
              <ClientRow key={c.entityId} c={c} onOpen={sheet.setOpen} meta={<span className="shrink-0 text-[12px] text-muted">{ago(c.since)}</span>} />
            ))}
          </ul>
        </Card>
      ) : null}
      <ClientSheet v={v} c={sheet.open} onClose={sheet.close} />
    </div>
  );
}
