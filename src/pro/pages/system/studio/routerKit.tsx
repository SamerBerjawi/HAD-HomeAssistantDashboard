/**
 * Shared bits for the batch 4 (TP-Link router) concepts: formatters, the network and band words,
 * Wi-Fi signal bars, a client row, and the device sheet every client list opens, with block /
 * unblock and IP reservation when the router has them. Safety (owner, 2026-11-28): the Home
 * Assistant host can't be blocked, Access Control's mode is explained, and every block, reservation
 * or restart asks first.
 */
import { useState } from 'react';
import { Button, Chip } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import {
  Alert02Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  Download01Icon,
  EthernetPortIcon,
  IdeaIcon,
  InformationCircleIcon,
  PinIcon,
  SecurityLockIcon,
  SignalFull01Icon,
  SignalLow01Icon,
  SignalMedium01Icon,
  Upload01Icon,
  UserLock01Icon,
  Wifi01Icon,
  WifiOff01Icon
} from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import { ProSheet } from '../../../components/ProSheet';
import type { ClientNet, RouterClient, RouterModel } from '../../../lib/network/router';
import { Confirm, type Ask } from '../pageStates';
import { TONE_COLOR, type Tone } from '../systemKit';
import { Row } from './storageKit';
import type { RouterView } from './routerSamples';

export const NET_ICON: Record<ClientNet, IconSvgElement> = { main: Wifi01Icon, guest: UserLock01Icon, iot: IdeaIcon, wired: EthernetPortIcon, unknown: Wifi01Icon };
export const NET_WORD: Record<ClientNet, string> = { main: 'Home Wi-Fi', guest: 'Guest', iot: 'IoT', wired: 'Wired', unknown: 'Wi-Fi' };
export const NET_COLOR: Record<ClientNet, string> = { main: 'var(--accent)', guest: 'var(--muted)', iot: 'var(--warning)', wired: 'var(--success)', unknown: 'var(--accent)' };

/** Bytes per second as the router reports them. */
export const rate = (b: number | null) => (b == null ? '—' : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB/s` : b >= 1e3 ? `${Math.round(b / 1e3)} kB/s` : `${Math.round(b)} B/s`);
export const bytes = (b: number | null) => (b == null ? '—' : b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${Math.round(b / 1e6)} MB` : `${Math.round(b / 1e3)} kB`);
export const span = (s: number | null) => {
  if (s == null) return '—';
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  return d ? `${d} d ${h} h` : h ? `${h} h ${Math.floor((s % 3600) / 60)} min` : `${Math.max(1, Math.round(s / 60))} min`;
};
export const ago = (t: number | string) => {
  const ms = typeof t === 'number' ? t : Date.parse(t);
  if (!Number.isFinite(ms)) return '';
  const m = Math.round((Date.now() - ms) / 60_000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};
export const clock = (t: number) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/** Wi-Fi signal in words: −60 dBm and up is strong, below −70 weak. */
export function signalOf(dbm: number | null): { bars: number; tone: Tone; word: string } | null {
  if (dbm == null) return null;
  if (dbm >= -60) return { bars: 3, tone: 'success', word: 'Strong' };
  if (dbm >= -70) return { bars: 2, tone: 'success', word: 'Good' };
  if (dbm >= -80) return { bars: 1, tone: 'warning', word: 'Weak' };
  return { bars: 1, tone: 'danger', word: 'Very weak' };
}
export const weak = (c: RouterClient) => c.online && c.signal != null && c.signal < -70;
/** Close enough for 5 GHz yet on 2.4 GHz: worth moving if it can. */
export const couldMove = (c: RouterClient) => c.online && c.band === '2.4 GHz' && c.signal != null && c.signal >= -60;

export function Signal({ dbm, label = true }: { dbm: number | null; label?: boolean }) {
  const s = signalOf(dbm);
  if (!s) return null;
  return (
    <span className="inline-flex items-center gap-1 text-[12px] font-medium tabular-nums" style={{ color: TONE_COLOR[s.tone] }} title={`${dbm} dBm`}>
      <HugeiconsIcon icon={s.bars === 3 ? SignalFull01Icon : s.bars === 2 ? SignalMedium01Icon : SignalLow01Icon} size={14} />
      {label ? `${dbm} dBm` : null}
    </span>
  );
}

export function NetChip({ c }: { c: RouterClient }) {
  return (
    <Chip size="sm" variant="soft">
      <HugeiconsIcon icon={NET_ICON[c.net]} size={12} />
      <Chip.Label>{[NET_WORD[c.net], c.band].filter(Boolean).join(' · ')}</Chip.Label>
    </Chip>
  );
}

/** A client as a pressable row; `meta` replaces the right-hand side. */
export function ClientRow({ c, onOpen, meta }: { c: RouterClient; onOpen: (c: RouterClient) => void; meta?: React.ReactNode }) {
  return (
    <li className="border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] first:border-t-0">
      <Button variant="ghost" className="h-auto w-full justify-start gap-3 rounded-2xl px-1 py-2.5 text-left" onPress={() => onOpen(c)} aria-label={`${c.name}, details`}>
        <span className={cn('pro-soft grid size-9 shrink-0 place-items-center rounded-full', !c.online && 'opacity-60')}>
          <HugeiconsIcon icon={c.online ? NET_ICON[c.net] : WifiOff01Icon} size={16} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 truncate text-[15px] font-medium">
            {c.name}
            {c.blocked ? <HugeiconsIcon icon={SecurityLockIcon} size={13} className="shrink-0 text-[var(--danger)]" aria-label="Blocked" /> : null}
          </span>
          <span className="block truncate font-mono text-[12px] text-muted">{[c.ip, c.online ? '' : ago(c.since)].filter(Boolean).join(' · ') || c.mac}</span>
        </span>
        {meta ?? (
          <span className="flex shrink-0 items-center gap-2">
            {c.online ? <Signal dbm={c.signal} /> : null}
            <span className="hidden @[480px]:inline-flex">
              <NetChip c={c} />
            </span>
          </span>
        )}
      </Button>
    </li>
  );
}

/** The client sheet's state, for any list that opens one. */
export function useClientSheet() {
  const [open, setOpen] = useState<RouterClient | null>(null);
  return { open, setOpen, close: () => setOpen(null) };
}

/** One device: everything the router says about it, and block / reserve when the router has them. */
export function ClientSheet({ v, c, onClose }: { v: RouterView; c: RouterClient | null; onClose: () => void }) {
  const [ask, setAsk] = useState<(Ask & { run: () => void }) | null>(null);
  const r = v.r;
  const canBlock = !!r.access && !!c?.mac && !!r.deviceId;
  const canReserve = r.reservations != null && !!c?.mac && !!c?.ip && !!r.deviceId;
  const blockNote = r.access && (!r.access.on || r.access.mode !== 'blacklist') ? (r.access.mode === 'whitelist' ? 'Access Control is in whitelist mode: the block list does nothing until it is in blacklist mode.' : 'Access Control is off: the router keeps the block list but doesn’t enforce it.') : '';
  return (
    <>
      <ProSheet isOpen={c !== null} onOpenChange={(o) => !o && onClose()} title={c?.name ?? ''} subtitle={c ? `${NET_WORD[c.net]}${c.band ? ` · ${c.band}` : ''} · ${c.online ? 'online' : 'offline'}` : ''} icon={c ? NET_ICON[c.net] : Wifi01Icon} page="network" size="md">
        {c ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col">
              <Row label="IP address">{c.ip || '—'}</Row>
              <Row label="MAC address">
                <span className="font-mono">{c.mac || '—'}</span>
              </Row>
              {c.reservedIp ? <Row label="Reserved IP">{c.reservedIp}</Row> : null}
              {c.signal != null ? (
                <Row label="Signal">
                  <Signal dbm={c.signal} /> {signalOf(c.signal)?.word}
                </Row>
              ) : null}
              {c.txRate != null ? <Row label="Link rate">{`${c.txRate} ↑ / ${c.rxRate ?? '—'} ↓ Mbit/s`}</Row> : null}
              {c.down != null || c.up != null ? (
                <Row label="Right now">
                  <span className="inline-flex items-center gap-1">
                    <HugeiconsIcon icon={Download01Icon} size={12} />
                    {rate(c.down)}
                    <HugeiconsIcon icon={Upload01Icon} size={12} className="ml-2" />
                    {rate(c.up)}
                  </span>
                </Row>
              ) : null}
              {c.traffic != null ? <Row label="Data used">{bytes(c.traffic)}</Row> : null}
              <Row label={c.online ? 'Online for' : 'Offline since'}>{c.online ? span(c.onlineFor) : ago(c.since)}</Row>
              {c.ap ? <Row label="Connected through">{c.ap}</Row> : null}
              {c.firstSeen != null ? <Row label="First seen">{new Date(c.firstSeen).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })}</Row> : null}
            </div>

            {c.isHost ? (
              <p className="pro-soft flex items-start gap-2 rounded-2xl px-3 py-2.5 text-[13px]">
                <HugeiconsIcon icon={InformationCircleIcon} size={16} className="mt-0.5 shrink-0" />
                This is the machine Home Assistant runs on. Blocking it would cut Home Assistant off from the router until you unblock it on the router’s own page, so HAD won’t.
              </p>
            ) : null}
            {canBlock && !c.isHost && blockNote ? (
              <p className="pro-soft flex items-start gap-2 rounded-2xl px-3 py-2.5 text-[13px]">
                <HugeiconsIcon icon={Alert02Icon} size={16} className="mt-0.5 shrink-0 text-[var(--warning)]" />
                {blockNote}
              </p>
            ) : null}
            {!r.access ? <p className="text-[12px] text-muted">Your router doesn’t offer Access Control to Home Assistant, so devices can’t be blocked from here.</p> : null}

            <div className="flex flex-wrap gap-2">
              {canBlock && !c.isHost ? (
                <Button
                  size="sm"
                  variant={c.blocked ? 'secondary' : 'danger-soft'}
                  className="gap-1.5 rounded-full"
                  onPress={() =>
                    setAsk(
                      c.blocked
                        ? { id: c.entityId, title: `Unblock ${c.name}?`, body: 'It can use the network again.', label: 'Unblock', icon: CheckmarkCircle02Icon, run: () => v.act.service('unblock_device', { mac: c.mac }) }
                        : { id: c.entityId, title: `Block ${c.name}?`, body: `${c.name} is added to the router’s block list and loses the network${blockNote ? ' once Access Control is on in blacklist mode' : ''}.`, label: 'Block', icon: SecurityLockIcon, danger: true, run: () => v.act.service('block_device', { mac: c.mac, name: c.name }) }
                    )
                  }
                >
                  <HugeiconsIcon icon={c.blocked ? CheckmarkCircle02Icon : SecurityLockIcon} size={15} />
                  {c.blocked ? 'Unblock' : 'Block'}
                </Button>
              ) : null}
              {canReserve ? (
                <Button
                  size="sm"
                  variant="secondary"
                  className="gap-1.5 rounded-full"
                  onPress={() =>
                    setAsk(
                      c.reservedIp
                        ? { id: c.entityId, title: `Stop reserving ${c.reservedIp}?`, body: `${c.name} may get a different address next time it connects.`, label: 'Remove', icon: Cancel01Icon, run: () => v.act.service('delete_reservation', { mac: c.mac }) }
                        : { id: c.entityId, title: `Always give ${c.name} ${c.ip}?`, body: 'The router reserves this address for it.', label: 'Reserve', icon: PinIcon, run: () => v.act.service('add_reservation', { mac: c.mac, ip: c.ip, comment: c.name }) }
                    )
                  }
                >
                  <HugeiconsIcon icon={c.reservedIp ? Cancel01Icon : PinIcon} size={15} />
                  {c.reservedIp ? 'Remove reservation' : 'Reserve this IP'}
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </ProSheet>
      <Confirm ask={ask} onClose={() => setAsk(null)} onConfirm={() => ask?.run()} page="network" />
    </>
  );
}

/** Live total over the clients, the router having no throughput sensor of its own. */
export function TrafficNow({ r, className }: { r: RouterModel; className?: string }) {
  if (!r.traffic) return null;
  return (
    <span className={cn('inline-flex items-center gap-3 text-[13px] font-semibold tabular-nums', className)}>
      <span className="inline-flex items-center gap-1">
        <HugeiconsIcon icon={Download01Icon} size={14} className="text-[var(--accent)]" />
        {rate(r.traffic.down)}
      </span>
      <span className="inline-flex items-center gap-1">
        <HugeiconsIcon icon={Upload01Icon} size={14} className="text-[var(--warning)]" />
        {rate(r.traffic.up)}
      </span>
    </span>
  );
}
