/**
 * AdGuard Home, batch 5 of the System & Network studio: "Policies" and "Filter lists", three
 * concepts each. Policies: the five switches (filtering, safe browsing, parental control, safe
 * search, query log), each with what it caught over the last 24 hours; protection off pauses all
 * of them, and turning the query log off stops every AdGuard sensor, so that asks first. Lists:
 * the integration's services (add a list by its address, turn one on or off, remove it, refresh
 * them all). Home Assistant has no entity listing your lists, so HAD can't show which you have;
 * every change asks first, and an added list only applies after a refresh, which HAD runs for you.
 */
import { useState } from 'react';
import { Button, InputGroup, Switch, TextField } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Alert02Icon, Baby01Icon, Database01Icon, Delete02Icon, FilterIcon, InformationCircleIcon, Link04Icon, NoteIcon, PlusSignIcon, Refresh01Icon, Search01Icon, Shield01Icon, ShieldBlockchainIcon, Timer01Icon, ToggleOffIcon, ToggleOnIcon } from '@hugeicons/core-free-icons';
import type { Toggle } from '../../../lib/network/router';
import { cn } from '@/lib/utils';
import { Confirm, type Ask } from '../pageStates';
import { Card, Fact, StatusChip, ToggleRow } from '../systemKit';
import { count, useAdGuardToggle } from './netKit';
import type { AdGuardService, AdGuardView } from './netSamples';

type P = { a: AdGuardView };

const ICON: Record<string, IconSvgElement> = { filtering: FilterIcon, safe_browsing: ShieldBlockchainIcon, parental_control: Baby01Icon, safe_search: Search01Icon, query_log: NoteIcon };
const WHAT: Record<string, string> = {
  filtering: 'Blocks ads and trackers from your lists',
  safe_browsing: 'Blocks known malware and phishing sites',
  parental_control: 'Blocks adult sites',
  safe_search: 'Forces safe results on search engines and YouTube',
  query_log: 'Keeps the counts every AdGuard sensor reads'
};
/** What a policy caught over the last 24 hours, from its sensor. */
function caught(a: AdGuardView['a'], key: string): { n: number; words: string } | null {
  const n = key === 'filtering' ? a.blocked : key === 'safe_browsing' ? a.safeBrowsing : key === 'parental_control' ? a.parental : key === 'safe_search' ? a.safeSearches : null;
  if (n == null) return null;
  return { n, words: key === 'safe_search' ? 'searches made safe' : 'blocked' };
}
const sub = (a: AdGuardView['a'], p: Toggle, paused: boolean) => {
  if (p.key === 'query_log') return p.on ? WHAT.query_log : 'Off: the AdGuard sensors have stopped updating';
  if (paused) return 'Paused while protection is off';
  const c = caught(a, p.key);
  return p.on ? (c ? `${count(c.n)} ${c.words} in 24 h` : WHAT[p.key] ?? '') : 'Off';
};

/** A · List: the switches in one card, each with what it caught. */
export function PoliciesList({ a: v }: P) {
  const { a } = v;
  const paused = a.protection ? !a.protection.on : false;
  const { toggle, dialog } = useAdGuardToggle(v);
  return (
    <Card title="Policies" icon={FilterIcon} aside={paused ? <StatusChip tone="danger">Protection off</StatusChip> : null}>
      <div className="grid gap-x-6 @[640px]:grid-cols-2">
        {a.policies.map((p) => (
          <ToggleRow key={p.entityId} icon={ICON[p.key] ?? FilterIcon} label={p.label} sub={sub(a, p, paused)} on={p.on} onChange={(x) => toggle(p, x)} />
        ))}
      </div>
      {dialog}
    </Card>
  );
}

/** B · Tiles: a tile per policy, what it caught as the number, the switch in the corner. */
export function PoliciesTiles({ a: v }: P) {
  const { a } = v;
  const paused = a.protection ? !a.protection.on : false;
  const { toggle, dialog } = useAdGuardToggle(v);
  return (
    <div className="grid grid-cols-1 gap-3 @[560px]:grid-cols-2 @[1000px]:grid-cols-5">
      {a.policies.map((p) => {
        const c = caught(a, p.key);
        const warn = p.key === 'query_log' && !p.on;
        return (
          <div key={p.entityId} className={cn('pro-surface flex min-w-0 flex-col gap-2 rounded-[24px] p-4', (!p.on || (paused && p.key !== 'query_log')) && 'opacity-70')}>
            <div className="flex items-center gap-2">
              <HugeiconsIcon icon={ICON[p.key] ?? FilterIcon} size={17} className={p.on ? 'text-[var(--accent)]' : 'text-muted'} />
              <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{p.label}</span>
              <Switch size="sm" isSelected={p.on} onChange={(x) => toggle(p, x)} aria-label={p.label}>
                <Switch.Content>
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                </Switch.Content>
              </Switch>
            </div>
            <span className="text-[26px] font-semibold leading-none tabular-nums tracking-tight">{c ? count(c.n) : p.on ? 'On' : 'Off'}</span>
            <span className={cn('text-[12px]', warn ? 'text-[var(--danger)]' : 'text-muted')}>{c ? `${c.words} in 24 h` : sub(a, p, paused)}</span>
          </div>
        );
      })}
      {dialog}
    </div>
  );
}

/** C · Layers: protection on top, the four filters hanging under it, the query log apart with its warning. */
export function PoliciesLayers({ a: v }: P) {
  const { a } = v;
  const on = a.protection?.on ?? true;
  const { toggle, dialog } = useAdGuardToggle(v);
  const filters = a.policies.filter((p) => p.key !== 'query_log');
  const log = a.policies.find((p) => p.key === 'query_log');
  return (
    <Card>
      {a.protection ? <ToggleRow icon={Shield01Icon} label="Protection" sub={on ? 'Master switch: the filters below apply' : 'Off: every filter below is bypassed'} on={on} onChange={(x) => toggle(a.protection!, x)} /> : null}
      <div className={cn('ml-[18px] flex flex-col border-l-2 pl-5', on ? 'border-[color-mix(in_oklab,var(--accent)_40%,transparent)]' : 'border-dashed border-[color-mix(in_oklab,var(--danger)_50%,transparent)] opacity-60')}>
        {filters.map((p) => (
          <ToggleRow key={p.entityId} icon={ICON[p.key] ?? FilterIcon} label={p.label} sub={sub(a, p, !on)} on={p.on} onChange={(x) => toggle(p, x)} />
        ))}
      </div>
      {log ? (
        <div className="border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] pt-1">
          <ToggleRow icon={NoteIcon} label={log.label} sub={sub(a, log, false)} on={log.on} onChange={(x) => toggle(log, x)} />
          {!log.on ? (
            <span className="flex items-center gap-1.5 text-[12px] text-[var(--danger)]">
              <HugeiconsIcon icon={Alert02Icon} size={13} />
              The numbers on this page are frozen until the query log is back on.
            </span>
          ) : null}
        </div>
      ) : null}
      {dialog}
    </Card>
  );
}

/** Well-known DNS block lists, by the address AdGuard fetches them from. */
const KNOWN = [
  { name: 'AdGuard DNS filter', url: 'https://adguardteam.github.io/HostlistsRegistry/assets/filter_1.txt', what: 'AdGuard’s own list: ads and trackers' },
  { name: 'AdAway Default Blocklist', url: 'https://adguardteam.github.io/HostlistsRegistry/assets/filter_2.txt', what: 'Mobile ads' },
  { name: 'OISD Big', url: 'https://big.oisd.nl', what: 'Ads, trackers and malware, few false blocks' },
  { name: 'Steven Black hosts', url: 'https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts', what: 'Ads and malware, merged from many lists' }
];

type Pending = { ask: Ask; run: () => Promise<unknown> | void };
function useLists(v: AdGuardView) {
  const [pending, setPending] = useState<Pending | null>(null);
  const call = (name: AdGuardService, data: Record<string, unknown>) => v.act.service(name, data);
  const add = (name: string, url: string) =>
    setPending({
      ask: { id: 'add', title: `Add ${name}?`, body: `AdGuard downloads ${url} and refreshes your lists, so the rule count and what is blocked change. If you already have this list, nothing changes.`, label: 'Add and refresh', icon: PlusSignIcon },
      run: async () => {
        await call('add_url', { name, url });
        await call('refresh', { force: true });
      }
    });
  const change = (kind: 'enable_url' | 'disable_url' | 'remove_url', url: string) =>
    setPending({
      ask: { id: kind, title: kind === 'remove_url' ? 'Remove this list?' : kind === 'enable_url' ? 'Turn this list on?' : 'Turn this list off?', body: `${url}${kind === 'remove_url' ? ' is removed from AdGuard; you can add it again by its address.' : kind === 'enable_url' ? ' starts blocking again.' : ' stops blocking until you turn it back on.'}`, label: kind === 'remove_url' ? 'Remove' : kind === 'enable_url' ? 'Turn on' : 'Turn off', icon: kind === 'remove_url' ? Delete02Icon : kind === 'enable_url' ? ToggleOnIcon : ToggleOffIcon, danger: kind === 'remove_url' },
      run: () => call(kind, { url })
    });
  const refresh = () => void call('refresh', { force: true });
  const dialog = <Confirm ask={pending?.ask ?? null} onClose={() => setPending(null)} onConfirm={() => void pending?.run()} page="network" />;
  return { add, change, refresh, dialog };
}
const validUrl = (u: string) => /^https?:\/\/\S+\.\S+/i.test(u.trim());

function RefreshButton({ onPress }: { onPress: () => void }) {
  return (
    <Button size="sm" variant="secondary" className="gap-1.5 rounded-full" onPress={onPress}>
      <HugeiconsIcon icon={Refresh01Icon} size={15} />
      Refresh lists
    </Button>
  );
}
const NOTE = 'Home Assistant can’t list the lists you have, so HAD can’t show them; AdGuard’s own page does.';
function Note() {
  return (
    <span className="flex items-start gap-1.5 text-[12px] text-muted">
      <HugeiconsIcon icon={InformationCircleIcon} size={13} className="mt-px shrink-0" />
      {NOTE}
    </span>
  );
}

/** A · Suggested: rules and speed, then well-known lists to add with one tap (asked first). */
export function ListsSuggested({ a: v }: P) {
  const { a } = v;
  const l = useLists(v);
  return (
    <Card title="Filter lists" icon={Database01Icon} aside={<RefreshButton onPress={l.refresh} />}>
      <div className="grid grid-cols-2 gap-3">
        <Fact icon={Database01Icon} label="Rules across your lists" value={count(a.rules)} />
        <Fact icon={Timer01Icon} label="Answer time" value={a.speed == null ? '—' : `${a.speed.toFixed(1)} ${a.speedUnit}`} />
      </div>
      <span className="text-[13px] font-semibold">Well-known lists</span>
      <div className="grid gap-2 @[640px]:grid-cols-2">
        {KNOWN.map((k) => (
          <div key={k.url} className="pro-soft flex min-w-0 items-center gap-3 rounded-[18px] px-3.5 py-2.5">
            <HugeiconsIcon icon={FilterIcon} size={16} className="shrink-0 text-muted" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-medium">{k.name}</span>
              <span className="block truncate text-[12px] text-muted">{k.what}</span>
            </span>
            <Button size="sm" variant="tertiary" className="shrink-0 gap-1 rounded-full" onPress={() => l.add(k.name, k.url)}>
              <HugeiconsIcon icon={PlusSignIcon} size={14} />
              Add
            </Button>
          </div>
        ))}
      </div>
      <Note />
      {l.dialog}
    </Card>
  );
}

function UrlField({ label, value, onChange, placeholder, icon }: { label: string; value: string; onChange: (s: string) => void; placeholder: string; icon: IconSvgElement }) {
  return (
    <TextField aria-label={label} value={value} onChange={onChange} className="min-w-0 flex-1">
      <InputGroup fullWidth variant="secondary">
        <InputGroup.Prefix>
          <HugeiconsIcon icon={icon} size={15} className="text-muted" />
        </InputGroup.Prefix>
        <InputGroup.Input placeholder={placeholder} />
      </InputGroup>
    </TextField>
  );
}

/** B · By address: every list service on one form, for lists you already know the address of. */
export function ListsForm({ a: v }: P) {
  const { a } = v;
  const l = useLists(v);
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const ok = validUrl(url);
  const btn = (label: string, icon: IconSvgElement, onPress: () => void, disabled: boolean, danger = false) => (
    <Button size="sm" variant={danger ? 'danger-soft' : 'secondary'} className="gap-1.5 rounded-full" isDisabled={disabled} onPress={onPress}>
      <HugeiconsIcon icon={icon} size={15} />
      {label}
    </Button>
  );
  return (
    <Card title="Filter lists" icon={Database01Icon} aside={<span className="text-[13px] text-muted tabular-nums">{count(a.rules)} rules</span>}>
      <div className="flex flex-col gap-2 @[640px]:flex-row">
        <UrlField label="List address" value={url} onChange={setUrl} placeholder="https://… list address" icon={Link04Icon} />
        <UrlField label="List name" value={name} onChange={setName} placeholder="Name (to add it)" icon={NoteIcon} />
      </div>
      <div className="flex flex-wrap gap-2">
        {btn('Add', PlusSignIcon, () => l.add(name.trim(), url.trim()), !ok || !name.trim())}
        {btn('Turn on', ToggleOnIcon, () => l.change('enable_url', url.trim()), !ok)}
        {btn('Turn off', ToggleOffIcon, () => l.change('disable_url', url.trim()), !ok)}
        {btn('Remove', Delete02Icon, () => l.change('remove_url', url.trim()), !ok, true)}
        <span className="ml-auto">
          <RefreshButton onPress={l.refresh} />
        </span>
      </div>
      <Note />
      {l.dialog}
    </Card>
  );
}

/** C · Compact: the rule count with Refresh, and the well-known lists as pills. */
export function ListsCompact({ a: v }: P) {
  const { a } = v;
  const l = useLists(v);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3">
        <HugeiconsIcon icon={Database01Icon} size={20} className="text-[var(--accent)]" />
        <span className="text-[26px] font-semibold leading-none tabular-nums tracking-tight">{count(a.rules)}</span>
        <span className="text-[14px] text-muted">filter rules</span>
        <span className="ml-auto">
          <RefreshButton onPress={l.refresh} />
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-[13px] text-muted">
          <HugeiconsIcon icon={PlusSignIcon} size={13} />
          Add a list
        </span>
        {KNOWN.map((k) => (
          <Button key={k.url} size="sm" variant="tertiary" className="gap-1 rounded-full" onPress={() => l.add(k.name, k.url)}>
            <HugeiconsIcon icon={FilterIcon} size={13} />
            {k.name}
          </Button>
        ))}
      </div>
      <Note />
      {l.dialog}
    </Card>
  );
}
