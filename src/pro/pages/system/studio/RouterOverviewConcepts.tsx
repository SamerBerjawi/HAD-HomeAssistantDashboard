/**
 * TP-Link router, batch 4 of the System & Network studio: "Overview" and "Wi-Fi", three concepts
 * each. Overview: internet status, connection type, WAN IPv4 / IPv6, router address, public IP,
 * model and firmware, WAN uptime, processor and memory, clients and live traffic, restart, and
 * "Open router page", which pauses Home Assistant's polling first (the router allows one admin
 * login at a time). Wi-Fi: every network (home, guest, IoT, MLO) by band with its switch and the
 * clients on it. Anything the router doesn't report is left out.
 */
import { useState } from 'react';
import { Button, Switch } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import {
  Activity01Icon,
  Clock01Icon,
  CpuIcon,
  GlobalIcon,
  HomeWifiIcon,
  IdeaIcon,
  Link01Icon,
  LinkSquare02Icon,
  RamMemoryIcon,
  Refresh01Icon,
  Router01Icon,
  UserGroupIcon,
  UserLock01Icon,
  Wifi01Icon,
  WifiOff01Icon
} from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import { BandDial } from '../../../ui/BandDial';
import type { RouterModel, WifiGroup } from '../../../lib/network/router';
import { Confirm, type Ask } from '../pageStates';
import { Card, Fact, StatusChip, TONE_COLOR, ToggleRow, toneOf, wordTone, type Tone } from '../systemKit';
import { Meter } from './OverviewConcepts';
import { Row } from './storageKit';
import { span, TrafficNow } from './routerKit';
import type { RouterView } from './routerSamples';

const online = (r: RouterModel) => r.clients.filter((c) => c.online);
const clientCount = (r: RouterModel) => r.counts.total ?? online(r).length;
const internetTone = (r: RouterModel): Tone => (r.internet ? wordTone(r.internet) : 'warning');
const internetWord = (r: RouterModel) => (r.internet ? r.internet[0].toUpperCase() + r.internet.slice(1) : 'Not reported');
const loads = (r: RouterModel) =>
  [
    r.cpu != null && { key: 'cpu', label: 'Processor', icon: CpuIcon, value: r.cpu, tone: toneOf(r.cpu, 60, 85), word: r.cpu < 60 ? 'Optimal' : r.cpu < 85 ? 'Elevated' : 'High', band: [0, 60] as [number, number] },
    r.memory != null && { key: 'mem', label: 'Memory', icon: RamMemoryIcon, value: r.memory, tone: toneOf(r.memory, 70, 90), word: r.memory < 70 ? 'Optimal' : r.memory < 90 ? 'Elevated' : 'Critical', band: [0, 70] as [number, number] }
  ].filter((x): x is Exclude<typeof x, false> => !!x);

/** Restart and "Open router page", both asking first. */
function RouterButtons({ v }: { v: RouterView }) {
  const r = v.r;
  const [ask, setAsk] = useState<Ask | null>(null);
  return (
    <>
      {r.adminUrl ? (
        <Button
          size="sm"
          variant="secondary"
          className="gap-1.5 rounded-full"
          onPress={() =>
            setAsk({
              id: 'admin',
              title: 'Open the router’s page?',
              body: r.dataFetching?.on
                ? 'The router lets one admin sign in at a time, so HAD pauses Home Assistant’s polling first. It starts again by itself (after 20 minutes unless you changed it).'
                : 'Home Assistant’s polling is already paused, so you can sign in.',
              label: 'Open',
              icon: LinkSquare02Icon
            })
          }
        >
          <HugeiconsIcon icon={LinkSquare02Icon} size={15} />
          Router page
        </Button>
      ) : null}
      {r.reboot ? (
        <Button size="sm" variant="secondary" className="gap-1.5 rounded-full" onPress={() => setAsk({ id: r.reboot!, title: 'Restart the router?', body: 'Every device loses the network for a few minutes, Home Assistant included.', label: 'Restart', icon: Refresh01Icon, danger: true })}>
          <HugeiconsIcon icon={Refresh01Icon} size={15} />
          Restart
        </Button>
      ) : null}
      <Confirm ask={ask} onClose={() => setAsk(null)} onConfirm={(a) => (a.id === 'admin' ? v.act.pauseForAdmin() : v.act.press(a.id))} page="network" />
    </>
  );
}

function facts(r: RouterModel) {
  return [
    r.connectionType && <Fact key="ct" icon={GlobalIcon} label="Connection" value={connectionWord(r.connectionType)} />,
    r.wanIp && <Fact key="wan" icon={Link01Icon} label="WAN address" value={r.wanIp} sub={r.wanIpv6 || undefined} />,
    r.lanIp && <Fact key="lan" icon={Router01Icon} label="Router address" value={r.lanIp} />,
    r.publicIp && <Fact key="pub" icon={GlobalIcon} label="Public IP" value={r.publicIp} />,
    r.wanUptime != null && <Fact key="up" icon={Clock01Icon} label="Internet up for" value={span(r.wanUptime)} />,
    <Fact key="cl" icon={UserGroupIcon} label="Clients" value={String(clientCount(r))} sub={r.mesh.length > 1 ? `on ${r.mesh.length} mesh units` : undefined} />
  ].filter(Boolean);
}

// ── Overview ─────────────────────────────────────────────────────────────

export function OverviewGateway({ r: v }: { r: RouterView }) {
  const r = v.r;
  return (
    <Card
      title={r.name}
      icon={Router01Icon}
      aside={
        <>
          <StatusChip tone={internetTone(r)}>Internet {internetWord(r).toLowerCase()}</StatusChip>
          <RouterButtons v={v} />
        </>
      }
    >
      {r.model || r.firmware ? <p className="-mt-2 text-[13px] text-muted">{[r.model, r.firmware && `firmware ${r.firmware}`].filter(Boolean).join(' · ')}</p> : null}
      <div className="flex flex-col gap-4 @[900px]:flex-row @[900px]:items-center">
        <div className="grid flex-1 grid-cols-2 gap-3 @[560px]:grid-cols-3">{facts(r)}</div>
        {loads(r).length ? (
          <div className="grid grid-cols-2 gap-3 @[900px]:w-[260px]">
            {loads(r).map((l) => (
              <div key={l.key} className="flex flex-col items-center text-center">
                <BandDial value={l.value} band={l.band} hue={TONE_COLOR[l.tone]} px={110} fluid />
                <span className="-mt-[22%] text-[17px] font-semibold tabular-nums">{l.value.toFixed(0)}%</span>
                <span className="flex items-center gap-1 text-[12px] font-medium" style={{ color: TONE_COLOR[l.tone] }}>
                  <HugeiconsIcon icon={l.icon} size={12} />
                  {l.label}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      <TrafficNow r={r} className="text-muted" />
    </Card>
  );
}

/** The integration's connection type in words: dynamic_ip → "Dynamic IP". */
const CONNECTION: Record<string, string> = { dynamic_ip: 'Dynamic IP', static_ip: 'Static IP', pppoe: 'PPPoE', l2tp: 'L2TP', pptp: 'PPTP', dslite: 'DS-Lite' };
export const connectionWord = (t: string) => CONNECTION[t.toLowerCase()] ?? t.replace(/_/g, ' ');

/** A node on the path: an icon on a tile washed in its state colour, with a ringed status light. */
function Stop({ icon, label, sub, tone }: { icon: IconSvgElement; label: string; sub: string; tone: Tone }) {
  const hue = TONE_COLOR[tone];
  return (
    <div className="flex w-[72px] min-w-0 shrink-0 flex-col items-center text-center @[560px]:w-[96px] @[700px]:w-[120px]">
      <span className="relative grid size-14 place-items-center rounded-[20px] @[700px]:size-[72px] @[700px]:rounded-[24px]" style={{ background: `color-mix(in oklab, ${hue} 14%, transparent)`, color: hue }}>
        <HugeiconsIcon icon={icon} size={28} />
        <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full ring-[3px] ring-[var(--surface)]" style={{ background: hue }} />
      </span>
      <span className="mt-2.5 max-w-full truncate text-[15px] font-semibold">{label}</span>
      <span className="max-w-full truncate text-[12px] text-muted">{sub}</span>
    </div>
  );
}
/** The line between two stops: data flowing along it while all is well, dashed and still otherwise. */
function Link({ tone, children }: { tone: Tone; children?: React.ReactNode }) {
  const hue = TONE_COLOR[tone];
  const ok = tone === 'success';
  return (
    <div className="flex min-w-[16px] flex-1 flex-col items-center gap-1.5 pt-[25px] @[700px]:pt-[33px]">
      <svg aria-hidden className="h-1.5 w-full overflow-visible">
        <line x1="3" x2="100%" y1="3" y2="3" stroke={hue} strokeOpacity={ok ? 0.25 : 0.7} strokeWidth="2" strokeLinecap="round" strokeDasharray={ok ? undefined : '6 6'} />
        {ok ? <line x1="3" x2="100%" y1="3" y2="3" stroke={hue} strokeWidth="2" strokeLinecap="round" strokeDasharray="6 14" className="motion-safe:[animation:pro-cable_1.1s_linear_infinite]" /> : null}
      </svg>
      <span className="hidden text-[11px] text-muted @[560px]:inline">{children}</span>
    </div>
  );
}
function ColumnHead({ icon, children }: { icon: IconSvgElement; children: React.ReactNode }) {
  return (
    <p className="mb-1 flex items-center gap-1.5 border-b border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] pb-2 text-[12px] font-semibold uppercase tracking-wide text-muted">
      <HugeiconsIcon icon={icon} size={14} />
      {children}
    </p>
  );
}

export function OverviewPath({ r: v }: { r: RouterView }) {
  const r = v.r;
  const net = internetTone(r);
  const ls = loads(r);
  const routerTone: Tone = ls.some((l) => l.tone === 'danger') ? 'danger' : ls.some((l) => l.tone === 'warning') ? 'warning' : 'success';
  const conn = r.connectionType ? connectionWord(r.connectionType) : '';
  return (
    <Card title="From the internet to your home" icon={Activity01Icon} aside={<RouterButtons v={v} />}>
      <div className="flex items-start justify-between gap-1 @[700px]:gap-3">
        <Stop icon={net === 'danger' ? WifiOff01Icon : GlobalIcon} label="Internet" sub={internetWord(r)} tone={net} />
        <Link tone={net}>{conn}</Link>
        <Stop icon={Router01Icon} label={r.name} sub={r.model || 'Router'} tone={routerTone} />
        <Link tone="success">
          <TrafficNow r={r} className="text-[11px] font-medium" />
        </Link>
        <Stop icon={HomeWifiIcon} label="Home" sub={`${clientCount(r)} devices`} tone="success" />
      </div>
      {/* On a phone the line is too short for its labels, so they sit under the path. */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px] text-muted @[560px]:hidden">
        {conn ? <span>{conn}</span> : null}
        <TrafficNow r={r} className="font-medium" />
      </div>
      {/* Firmware is in the section's summary, so it isn't repeated here. */}
      <div className="grid gap-x-10 gap-y-4 @[700px]:grid-cols-2">
        <div className="flex flex-col">
          <ColumnHead icon={GlobalIcon}>Internet</ColumnHead>
          {conn ? <Row label="Connection">{conn}</Row> : null}
          {r.wanIp ? <Row label="WAN address">{r.wanIp}</Row> : null}
          {r.wanIpv6 ? <Row label="IPv6">{r.wanIpv6}</Row> : null}
          {r.publicIp ? <Row label="Public IP">{r.publicIp}</Row> : null}
          {r.wanUptime != null ? <Row label="Up for">{span(r.wanUptime)}</Row> : null}
        </div>
        <div className="flex flex-col">
          <ColumnHead icon={Router01Icon}>Router</ColumnHead>
          {r.lanIp ? <Row label="Address">{r.lanIp}</Row> : null}
          {ls.map((l) => (
            <Row key={l.key} label={l.label}>
              <span className="inline-flex items-center gap-2.5">
                <span aria-hidden className="h-1.5 w-16 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]">
                  <span className="block h-full rounded-full" style={{ width: `${Math.min(100, l.value)}%`, background: TONE_COLOR[l.tone] }} />
                </span>
                <span style={{ color: TONE_COLOR[l.tone] }}>{l.value.toFixed(0)}%</span>
                <span className="font-medium text-muted">{l.word}</span>
              </span>
            </Row>
          ))}
        </div>
      </div>
    </Card>
  );
}

export function OverviewConsole({ r: v }: { r: RouterView }) {
  const r = v.r;
  const tone = internetTone(r);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <span className="relative flex size-3">
          <span className="absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none" style={{ background: TONE_COLOR[tone] }} />
          <span className="relative inline-flex size-3 rounded-full" style={{ background: TONE_COLOR[tone] }} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-semibold">
            Internet {internetWord(r).toLowerCase()}
            {r.wanUptime != null ? <span className="font-normal text-muted"> · up {span(r.wanUptime)}</span> : null}
          </p>
          <p className="truncate text-[13px] text-muted">{[r.name, r.model, r.wanIp && `WAN ${r.wanIp}`, r.lanIp && `router ${r.lanIp}`, `${clientCount(r)} devices`].filter(Boolean).join(' · ')}</p>
        </div>
        <TrafficNow r={r} />
        <div className="flex gap-2">
          <RouterButtons v={v} />
        </div>
      </div>
      {loads(r).length ? (
        <div className="flex flex-col gap-2.5 border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] pt-3">
          {loads(r).map((l) => (
            <Meter key={l.key} icon={l.icon} label={l.label} value={l.value} text={`${l.value.toFixed(0)}%`} tone={l.tone} word={l.word} />
          ))}
        </div>
      ) : null}
    </Card>
  );
}

// ── Wi-Fi ─────────────────────────────────────────────────────────────────

const GROUPS: { g: WifiGroup; name: string; icon: IconSvgElement; net?: 'main' | 'guest' | 'iot' }[] = [
  { g: 'Main', name: 'Home', icon: HomeWifiIcon, net: 'main' },
  { g: 'Guest', name: 'Guest', icon: UserLock01Icon, net: 'guest' },
  { g: 'IoT', name: 'IoT', icon: IdeaIcon, net: 'iot' },
  { g: 'MLO', name: 'MLO', icon: Wifi01Icon }
];
const BANDS = ['2.4 GHz', '5 GHz', '6 GHz'] as const;
const groupsOf = (r: RouterModel) => GROUPS.filter((x) => r.radios.some((y) => y.group === x.g));
const bandsOf = (r: RouterModel) => BANDS.filter((b) => r.radios.some((y) => y.band === b));
/** Clients on a network (and band); MLO clients are on the home network. */
const onNet = (r: RouterModel, g: WifiGroup, band?: string) => online(r).filter((c) => (g === 'MLO' ? c.band === 'MLO' : c.net === GROUPS.find((x) => x.g === g)?.net && c.band !== 'MLO') && (!band || c.band === band)).length;
const cell = (r: RouterModel, g: WifiGroup, b: string) => r.radios.find((x) => x.group === g && x.band === b);

function OnOff({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <Switch size="sm" isSelected={on} onChange={onChange} aria-label={label}>
      <Switch.Content>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
      </Switch.Content>
    </Switch>
  );
}
function Fetching({ v }: { v: RouterView }) {
  const f = v.r.dataFetching;
  if (!f) return null;
  return <ToggleRow icon={Activity01Icon} label="Router data fetching" sub={f.on ? 'Home Assistant polls the router for these numbers' : 'Paused: the numbers here are frozen'} on={f.on} onChange={(on) => v.act.toggle(f.entityId, on)} />;
}

export function WifiGrid({ r: v }: { r: RouterView }) {
  const r = v.r;
  const bands = bandsOf(r);
  return (
    <Card title="Wi-Fi" icon={Wifi01Icon} aside={<span className="text-[13px] text-muted">{`${r.radios.filter((x) => x.on).length} of ${r.radios.length} on`}</span>}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] border-separate border-spacing-y-1.5 text-[14px]">
          <thead>
            <tr className="text-left text-[12px] text-muted">
              <th className="font-medium">Network</th>
              {bands.map((b) => (
                <th key={b} className="text-center font-medium">
                  {b}
                </th>
              ))}
              <th className="text-right font-medium">Devices</th>
            </tr>
          </thead>
          <tbody>
            {groupsOf(r).map((x) => (
              <tr key={x.g}>
                <td className="pr-3">
                  <span className="flex items-center gap-2 font-medium">
                    <HugeiconsIcon icon={x.icon} size={16} className="opacity-70" />
                    {x.name}
                  </span>
                </td>
                {bands.map((b) => {
                  const t = cell(r, x.g, b);
                  return (
                    <td key={b} className="text-center">
                      {t ? (
                        <span className="inline-flex flex-col items-center gap-0.5">
                          <OnOff label={t.label} on={t.on} onChange={(on) => v.act.toggle(t.entityId, on)} />
                          <span className="text-[11px] text-muted tabular-nums">{t.on ? onNet(r, x.g, b) : 'off'}</span>
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                  );
                })}
                <td className="text-right font-semibold tabular-nums">{onNet(r, x.g)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Fetching v={v} />
    </Card>
  );
}

export function WifiNetworks({ r: v }: { r: RouterView }) {
  const r = v.r;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 @[700px]:grid-cols-2 @[1100px]:grid-cols-4">
        {groupsOf(r).map((x) => {
          const list = r.radios.filter((y) => y.group === x.g);
          const anyOn = list.some((y) => y.on);
          return (
            <Card key={x.g} title={`${x.name} network`} icon={x.icon} aside={<StatusChip tone={anyOn ? 'success' : 'warning'}>{anyOn ? `${onNet(r, x.g)} devices` : 'Off'}</StatusChip>}>
              <div className="flex flex-col">
                {list.map((t) => (
                  <ToggleRow key={t.entityId} icon={Wifi01Icon} label={t.band} sub={t.on ? `${onNet(r, x.g, t.band)} connected` : 'Off'} on={t.on} onChange={(on) => v.act.toggle(t.entityId, on)} />
                ))}
              </div>
            </Card>
          );
        })}
      </div>
      {r.dataFetching ? (
        <Card>
          <Fetching v={v} />
        </Card>
      ) : null}
    </div>
  );
}

export function WifiBands({ r: v }: { r: RouterView }) {
  const r = v.r;
  return (
    <Card title="Wi-Fi by band" icon={Wifi01Icon}>
      <div className="grid gap-3 @[760px]:grid-cols-3">
        {bandsOf(r).map((b) => {
          const all = online(r).filter((c) => c.band === b).length;
          return (
            <div key={b} className="pro-soft flex flex-col gap-2 rounded-[20px] p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-[17px] font-semibold">{b}</span>
                <span className="text-[13px] text-muted tabular-nums">{all} devices</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {groupsOf(r).map((x) => {
                  const t = cell(r, x.g, b);
                  if (!t) return null;
                  return (
                    <Button key={t.entityId} size="sm" variant={t.on ? 'primary' : 'tertiary'} className="gap-1.5 rounded-full" aria-pressed={t.on} onPress={() => v.act.toggle(t.entityId, !t.on)}>
                      <HugeiconsIcon icon={t.on ? x.icon : WifiOff01Icon} size={14} />
                      {x.name}
                    </Button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <Fetching v={v} />
    </Card>
  );
}
