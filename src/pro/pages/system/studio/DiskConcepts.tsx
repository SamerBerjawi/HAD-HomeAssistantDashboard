/**
 * Disks & bays, three concepts (System & Network studio, batch 1). Every field the classic
 * "Physical disks & bays" section shows: bay, brand, model, status, capacity and type, serial and
 * slot, interface, SMART result with its last and next test, power-on hours and count, sleep,
 * temperature, busy, read and write with IOPS, what the disk is used for, its throughput history
 * and the empty bays.
 */
import { useState } from 'react';
import { Button, Chip } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Activity01Icon, Calendar03Icon, CheckmarkCircle02Icon, HardDriveIcon, HourglassIcon, TemperatureIcon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';
import { LineChart } from '../../../ui/bklit/LineChart';
import type { NasDisk } from '../../../lib/system/nas';
import { Card, Legend, NoHistory, StatusChip, TONE_COLOR, UsageGauge, toneOf, wordTone } from '../systemKit';
import type { NasStorageView } from './nasSamples';
import { asleep, bayColor, EmptyBay, emptyBays, hoursWords, Led, Row, shortDate, sleepWord, tempTone } from './storageKit';

const RW = [
  { key: 'read', label: 'Read', color: 'var(--accent)' },
  { key: 'write', label: 'Write', color: 'var(--warning)' }
];
const mbs = (v: number) => `${v.toFixed(1)} MB/s`;
const temp = (d: NasDisk) => (d.temperature == null ? '—' : `${d.temperature} °C`);
const join = (...parts: string[]) => parts.filter(Boolean).join(' · ');

type Spans = NasStorageView['spans'];
const onArc = (t: number) => Math.min(100, (t / 70) * 100);
function TempGauge({ d, spans }: { d: NasDisk; spans?: Spans }) {
  if (d.temperature == null) return null;
  // 0–70 °C on the arc.
  const r = spans?.[`t${d.bay}`];
  return <UsageGauge value={onArc(d.temperature)} text={`${d.temperature}°`} label="Temperature" icon={TemperatureIcon} warn={(45 / 70) * 100} bad={(55 / 70) * 100} range={r ? [onArc(r[0]), onArc(r[1])] : null} />;
}
function BusyGauge({ d, spans }: { d: NasDisk; spans?: Spans }) {
  if (d.utilization == null) return null;
  return <UsageGauge value={d.utilization} label={asleep(d) ? 'Asleep' : 'Busy'} icon={Activity01Icon} warn={70} bad={90} range={spans?.[`u${d.bay}`]} />;
}

function Smart({ d }: { d: NasDisk }) {
  if (!d.smart) return <span className="text-muted">—</span>;
  return <StatusChip tone={wordTone(d.smart)}>{`SMART ${d.smart}`}</StatusChip>;
}

// ── A · Sleds ────────────────────────────────────────────────────────────────

function Sled({ d, history, spans }: { d: NasDisk; history?: NasStorageView['diskHistory'][number]; spans?: Spans }) {
  const life = hoursWords(d.hours);
  return (
    <Card className="gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="pro-soft relative grid size-11 shrink-0 place-items-center rounded-2xl">
          <HugeiconsIcon icon={HardDriveIcon} size={20} />
          <span className="absolute right-1.5 bottom-1.5">
            <Led d={d} />
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[17px] font-semibold">Bay {d.bay}</span>
            {d.brand ? (
              <Chip size="sm" variant="soft" color="accent">
                <HugeiconsIcon icon={HardDriveIcon} size={12} />
                <Chip.Label>{d.brand}</Chip.Label>
              </Chip>
            ) : null}
          </div>
          <span className="block truncate font-mono text-[12px] text-muted" title={d.model}>
            {d.model || 'Disk'}
          </span>
        </div>
        {d.status ? <StatusChip tone={wordTone(d.status)}>{d.status}</StatusChip> : null}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <TempGauge d={d} spans={spans} />
        <BusyGauge d={d} spans={spans} />
      </div>
      <div className="flex flex-col divide-y divide-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
        <Row label="Capacity and type">{join(d.size, d.type) || '—'}</Row>
        <Row label="Serial and slot">
          <span className="font-mono">{join(d.serial, d.slot) || '—'}</span>
        </Row>
        {d.iface ? <Row label="Interface">{d.iface.toUpperCase()}</Row> : null}
        <Row label="SMART">
          <Smart d={d} />
        </Row>
        {d.smartLast || d.smartNext ? <Row label="Tests">{join(d.smartLast && `last ${shortDate(d.smartLast)}`, d.smartNext && `next ${shortDate(d.smartNext)}`)}</Row> : null}
        {d.hours ? <Row label="Powered on">{join(life.hours, d.powerOnCount && `${d.powerOnCount} starts`)}</Row> : null}
        {d.sleep ? <Row label="Sleep">{sleepWord(d.sleep)}</Row> : null}
        {d.usedFor ? <Row label="Used for">{d.usedFor}</Row> : null}
      </div>
      <div className="flex flex-col gap-2">
        <Legend items={[{ label: 'Read', value: join(d.read, d.readIops) || '—', color: 'var(--accent)' }, { label: 'Write', value: join(d.write, d.writeIops) || '—', color: 'var(--warning)' }]} />
        {history?.length ? <LineChart data={history} series={RW} height={96} formatValue={mbs} ariaLabel={`Bay ${d.bay} throughput`} /> : <NoHistory height={96} />}
      </div>
    </Card>
  );
}

export function DisksSleds({ v, onAdopt }: { v: NasStorageView; onAdopt?: () => void }) {
  const empty = emptyBays(v.nas);
  return (
    <div className="grid gap-3 @[640px]:grid-cols-2 @[960px]:grid-cols-4">
      {v.nas.disks.map((d) => (
        <Sled key={d.bay} d={d} history={v.diskHistory[d.bay]} spans={v.spans} />
      ))}
      {empty.map((b) => (
        <EmptyBay key={b} bay={b} adopt={v.nas.buttons.adopt} onAdopt={onAdopt} />
      ))}
    </div>
  );
}

// ── B · Matrix ───────────────────────────────────────────────────────────────

function Bar({ value, tone }: { value: number; tone: keyof typeof TONE_COLOR }) {
  return (
    <span className="ml-auto flex w-full max-w-[120px] items-center gap-2">
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]">
        <span className="block h-full rounded-full" style={{ width: `${Math.min(100, value)}%`, background: TONE_COLOR[tone] }} />
      </span>
    </span>
  );
}

export function DisksMatrix({ v }: { v: NasStorageView }) {
  const disks = v.nas.disks;
  const empty = emptyBays(v.nas);
  const cols = [...disks.map((d) => ({ bay: d.bay, d })), ...empty.map((bay) => ({ bay, d: null as NasDisk | null }))].sort((a, b) => a.bay - b.bay);
  const groups: { title: string; rows: { label: string; cell: (d: NasDisk) => React.ReactNode }[] }[] = [
    {
      title: 'Drive',
      rows: [
        { label: 'Model', cell: (d) => <span className="font-mono text-[12px]">{d.model || '—'}</span> },
        { label: 'Brand', cell: (d) => d.brand || '—' },
        { label: 'Capacity', cell: (d) => join(d.size, d.type) || '—' },
        { label: 'Interface', cell: (d) => join(d.iface.toUpperCase(), d.slot) || '—' },
        { label: 'Serial', cell: (d) => <span className="font-mono text-[12px]">{d.serial || '—'}</span> }
      ]
    },
    {
      title: 'Health',
      rows: [
        { label: 'Status', cell: (d) => (d.status ? <StatusChip tone={wordTone(d.status)}>{d.status}</StatusChip> : '—') },
        { label: 'SMART', cell: (d) => <Smart d={d} /> },
        { label: 'Last test', cell: (d) => (d.smartLast ? shortDate(d.smartLast) : '—') },
        { label: 'Next test', cell: (d) => (d.smartNext ? shortDate(d.smartNext) : '—') }
      ]
    },
    {
      title: 'Now',
      rows: [
        {
          label: 'Temperature',
          cell: (d) =>
            d.temperature == null ? (
              '—'
            ) : (
              <span className="flex items-center gap-2">
                <span style={{ color: TONE_COLOR[tempTone(d.temperature)] }}>{temp(d)}</span>
                <Bar value={(d.temperature / 70) * 100} tone={tempTone(d.temperature)} />
              </span>
            )
        },
        {
          label: 'Busy',
          cell: (d) =>
            d.utilization == null ? (
              '—'
            ) : (
              <span className="flex items-center gap-2">
                {d.utilization}%
                <Bar value={d.utilization} tone={toneOf(d.utilization, 70, 90)} />
              </span>
            )
        },
        { label: 'Read', cell: (d) => join(d.read, d.readIops) || '—' },
        { label: 'Write', cell: (d) => join(d.write, d.writeIops) || '—' },
        {
          label: 'Sleep',
          cell: (d) => (
            <span className="flex items-center gap-1.5">
              <Led d={d} />
              {sleepWord(d.sleep) || '—'}
            </span>
          )
        }
      ]
    },
    {
      title: 'Life',
      rows: [
        { label: 'Powered on', cell: (d) => (d.hours ? join(hoursWords(d.hours).hours, hoursWords(d.hours).span) : '—') },
        { label: 'Power cycles', cell: (d) => d.powerOnCount || '—' },
        { label: 'Used for', cell: (d) => d.usedFor || '—' }
      ]
    }
  ];
  const series = disks.map((d) => ({ key: `b${d.bay}`, label: `Bay ${d.bay}`, color: bayColor(d.bay) }));
  const merged = (k: 'read' | 'write') => {
    const first = disks.find((d) => v.diskHistory[d.bay]?.length);
    if (!first) return [];
    return v.diskHistory[first.bay].map((p, i) => ({ label: p.label, values: Object.fromEntries(disks.map((d) => [`b${d.bay}`, v.diskHistory[d.bay]?.[i]?.values[k] ?? null])) }));
  };
  return (
    <div className="flex flex-col gap-3">
      <Card className="p-0 sm:p-0">
        <div className="overflow-x-auto [scrollbar-width:thin]">
          <table className="w-full min-w-[560px] border-separate border-spacing-0 text-[13px]">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-[var(--surface)] p-4 text-left font-medium text-muted" />
                {cols.map((c) => (
                  <th key={c.bay} className="p-4 text-left">
                    <span className="flex items-center gap-2">
                      <span className="size-2.5 rounded-full" style={{ background: c.d ? bayColor(c.bay) : 'transparent', outline: c.d ? undefined : '1.5px dashed var(--muted)' }} />
                      <span className="text-[15px] font-semibold">Bay {c.bay}</span>
                      {c.d ? <Led d={c.d} /> : <span className="text-[12px] font-normal text-muted">Empty</span>}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => [
                <tr key={g.title}>
                  <td colSpan={cols.length + 1} className="sticky left-0 px-4 pt-4 pb-1 text-[11px] font-semibold tracking-wide text-[var(--accent)] uppercase">
                    {g.title}
                  </td>
                </tr>,
                ...g.rows.map((r) => (
                  <tr key={`${g.title}-${r.label}`} className="[&>td]:border-t [&>td]:border-[color-mix(in_oklab,var(--foreground)_6%,transparent)]">
                    <td className="sticky left-0 z-10 bg-[var(--surface)] px-4 py-2 whitespace-nowrap text-muted">{r.label}</td>
                    {cols.map((c) => (
                      <td key={c.bay} className={cn('px-4 py-2 font-medium tabular-nums', !c.d && 'text-muted')}>
                        {c.d ? r.cell(c.d) : ''}
                      </td>
                    ))}
                  </tr>
                ))
              ])}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="grid gap-3 @[860px]:grid-cols-2">
        {(['read', 'write'] as const).map((k) => (
          <Card key={k} title={k === 'read' ? 'Read, per disk' : 'Write, per disk'} icon={Activity01Icon}>
            <Legend items={series} />
            {merged(k).length ? <LineChart data={merged(k)} series={series} height={140} formatValue={mbs} ariaLabel={`${k} per disk`} /> : <NoHistory height={140} />}
          </Card>
        ))}
      </div>
    </div>
  );
}

// ── C · Focus ────────────────────────────────────────────────────────────────

/** How far from the last SMART test to the next one we are, 0–1. */
function testProgress(d: NasDisk) {
  const a = Date.parse(d.smartLast.replace(' ', 'T'));
  const b = Date.parse(d.smartNext.replace(' ', 'T'));
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return null;
  return Math.min(1, Math.max(0, (Date.now() - a) / (b - a)));
}

export function DisksFocus({ v }: { v: NasStorageView }) {
  const disks = v.nas.disks;
  const empty = emptyBays(v.nas);
  const worst = [...disks].sort((a, b) => Number(wordTone(b.smart || b.status) !== 'success') - Number(wordTone(a.smart || a.status) !== 'success'))[0];
  const [bay, setBay] = useState(worst?.bay ?? 1);
  const d = disks.find((x) => x.bay === bay) ?? disks[0];
  const bays = [...disks.map((x) => x.bay), ...empty].sort((a, b) => a - b);
  if (!d) return null;
  const life = hoursWords(d.hours);
  const prog = testProgress(d);
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${bays.length}, minmax(0, 1fr))` }}>
        {bays.map((b) => {
          const x = disks.find((k) => k.bay === b);
          if (!x)
            return (
              <div key={b} className="flex min-h-[76px] flex-col items-center justify-center rounded-[20px] border-2 border-dashed border-[color-mix(in_oklab,var(--foreground)_14%,transparent)] text-[12px] text-muted">
                <span className="font-semibold">Bay {b}</span>
                Empty
              </div>
            );
          const tone = wordTone(x.smart || x.status);
          return (
            <Button key={b} variant={b === bay ? 'primary' : 'secondary'} onPress={() => setBay(b)} className="h-auto min-h-[76px] w-full min-w-0 flex-col items-start gap-1 rounded-[20px] px-3 py-2.5 text-left" aria-pressed={b === bay}>
              <span className="flex w-full items-center gap-1.5 text-[13px] font-semibold">
                <HugeiconsIcon icon={HardDriveIcon} size={14} />
                Bay {b}
                <span className="ml-auto">
                  <Led d={x} />
                </span>
              </span>
              <span className="text-[18px] font-semibold tabular-nums">{temp(x)}</span>
              <span className="h-1 w-full rounded-full" style={{ background: TONE_COLOR[tone] }} />
            </Button>
          );
        })}
      </div>
      <div className="grid gap-3 @[900px]:grid-cols-[5fr_7fr]">
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            {d.brand ? <span className="text-[13px] font-semibold text-[var(--accent)]">{d.brand}</span> : null}
            <span className="ml-auto flex gap-1.5">
              {d.status ? <StatusChip tone={wordTone(d.status)}>{d.status}</StatusChip> : null}
            </span>
          </div>
          <span className="text-[22px] leading-tight font-semibold break-words">{d.model || `Bay ${d.bay}`}</span>
          <span className="text-[14px] text-muted">{join(d.size, d.type, d.iface.toUpperCase(), d.usedFor && `in ${d.usedFor}`)}</span>
          <div className="flex flex-col divide-y divide-[color-mix(in_oklab,var(--foreground)_8%,transparent)]">
            <Row label="Serial">
              <span className="font-mono">{d.serial || '—'}</span>
            </Row>
            <Row label="Slot">{d.slot || '—'}</Row>
            <Row label="Sleep">{sleepWord(d.sleep) || '—'}</Row>
          </div>
          <div className="pro-soft flex flex-col gap-2 rounded-[20px] p-3.5">
            <span className="flex items-center gap-2 text-[13px] font-semibold">
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={15} />
              SMART
              <span className="ml-auto">
                <Smart d={d} />
              </span>
            </span>
            {prog != null ? (
              <span className="relative h-1.5 rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]">
                <span className="absolute inset-y-0 left-0 rounded-full bg-[var(--accent)]" style={{ width: `${prog * 100}%` }} />
              </span>
            ) : null}
            <span className="flex justify-between text-[12px] text-muted">
              <span className="flex items-center gap-1">
                <HugeiconsIcon icon={Calendar03Icon} size={12} />
                {d.smartLast ? `Last ${shortDate(d.smartLast)}` : 'No test yet'}
              </span>
              {d.smartNext ? <span>Next {shortDate(d.smartNext)}</span> : null}
            </span>
          </div>
          {d.hours ? (
            <div className="pro-soft flex items-center gap-3 rounded-[20px] p-3.5">
              <HugeiconsIcon icon={HourglassIcon} size={18} className="text-[var(--accent)]" />
              <span className="flex flex-col">
                <span className="text-[17px] font-semibold tabular-nums">{life.span || life.hours}</span>
                <span className="text-[12px] text-muted">{join(life.hours, d.powerOnCount && `${d.powerOnCount} power cycles`)}</span>
              </span>
            </div>
          ) : null}
        </Card>
        <Card title="Right now" icon={Activity01Icon}>
          <div className="mx-auto grid w-full max-w-[460px] grid-cols-2 gap-3">
            <TempGauge d={d} spans={v.spans} />
            <BusyGauge d={d} spans={v.spans} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Read', rate: d.read, iops: d.readIops, color: 'var(--accent)' },
              { label: 'Write', rate: d.write, iops: d.writeIops, color: 'var(--warning)' }
            ].map((x) => (
              <div key={x.label} className="pro-soft flex flex-col rounded-[20px] px-4 py-3">
                <span className="flex items-center gap-1.5 text-[12px] text-muted">
                  <span className="size-2 rounded-full" style={{ background: x.color }} />
                  {x.label}
                </span>
                <span className="text-[19px] font-semibold tabular-nums">{x.rate || '—'}</span>
                {x.iops ? <span className="text-[12px] text-muted tabular-nums">{x.iops}</span> : null}
              </div>
            ))}
          </div>
          {v.diskHistory[d.bay]?.length ? <LineChart data={v.diskHistory[d.bay]} series={RW} formatValue={mbs} ariaLabel={`Bay ${d.bay} throughput`} /> : <NoHistory />}
        </Card>
      </div>
    </div>
  );
}
