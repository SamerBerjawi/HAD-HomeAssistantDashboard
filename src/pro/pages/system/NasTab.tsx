/**
 * The System page's UGreen NAS tab: the classic UgreenNasTab's sections in their order (overview
 * with power and fan controls and the throughput charts, storage pool, volume, disks) as pro
 * cards, on what the UGreen NAS integration reports. Power buttons ask first, as in classic.
 */
import { useState } from 'react';
import { AlertDialog, Button, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import {
  ArrowDataTransferVerticalIcon,
  Clock01Icon,
  CpuIcon,
  DatabaseIcon,
  Fan01Icon,
  HardDriveIcon,
  PowerIcon,
  RamMemoryIcon,
  Refresh01Icon,
  ServerStack01Icon,
  SunriseIcon,
  ThermometerIcon,
  Add01Icon,
  Cancel01Icon,
  DashboardSpeed01Icon,
  InformationCircleIcon
} from '@hugeicons/core-free-icons';
import { ArcGauge } from '../../ui/bklit/GaugeChart';
import { LineChart } from '../../ui/bklit/LineChart';
import type { NasHome } from '../../hooks/useNasHome';
import type { NasDisk, NasRate, NasSelect } from '../../lib/system/nas';
import { Card, Fact, Legend, NoHistory, Section, StatusChip, TONE_COLOR, UsageCard, timeLabel, toneOf, wordTone } from './systemKit';

type Ask = { id: string; title: string; body: string; label: string; icon: IconSvgElement; danger?: boolean };

function Gauge({ value, text, label, icon, warn, bad }: { value: number | null; text: string; label: string; icon: IconSvgElement; warn: number; bad: number }) {
  if (value == null) return null;
  return (
    <div className="@container w-full min-w-0">
      <ArcGauge className="w-full" value={value} centerText={text} label={label} icon={icon} accentColor={TONE_COLOR[toneOf(value, warn, bad)]} />
    </div>
  );
}

function Mode({ label, icon, sel, choose }: { label: string; icon: IconSvgElement; sel: NasSelect; choose: (id: string, o: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="flex items-center gap-1.5 text-[12px] font-medium text-muted">
        <HugeiconsIcon icon={icon} size={14} />
        {label}
      </span>
      {sel.options.length ? (
        <ToggleButtonGroup aria-label={label} size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([sel.value])} onSelectionChange={(k) => choose(sel.entityId, String([...k][0]))} className="flex-wrap">
          {sel.options.map((o) => (
            <ToggleButton key={o} id={o} className="text-[13px]">
              {o}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      ) : (
        <span className="text-[15px] font-semibold">{sel.value}</span>
      )}
    </div>
  );
}

const RATES: Record<'net' | 'disk' | 'vol', { title: string; icon: IconSvgElement; lines: [NasRate, string][] }> = {
  net: { title: 'Network', icon: ArrowDataTransferVerticalIcon, lines: [['netDown', 'Download'], ['netUp', 'Upload']] },
  disk: { title: 'Disk I/O', icon: HardDriveIcon, lines: [['diskRead', 'Read'], ['diskWrite', 'Write']] },
  vol: { title: 'Volume I/O', icon: DatabaseIcon, lines: [['volRead', 'Read'], ['volWrite', 'Write']] }
};
const LINE_COLORS = ['var(--accent)', 'var(--warning)'];

function DiskCard({ d }: { d: NasDisk }) {
  const tone = wordTone(d.status || d.smart);
  const facts: [string, string][] = [
    ['Size', d.size],
    ['Type', d.type],
    ['Temperature', d.temperature != null ? `${d.temperature.toFixed(0)} °C` : ''],
    ['Busy', d.utilization != null ? `${d.utilization.toFixed(0)}%` : ''],
    ['Read', d.read],
    ['Write', d.write],
    ['SMART', [d.smart, d.smartLast].filter(Boolean).join(' · ')],
    ['Next SMART', d.smartNext],
    ['Powered on', d.hours],
    ['State', d.sleep],
    ['Used for', d.usedFor],
    ['Serial', d.serial]
  ];
  return (
    <Card title={`Bay ${d.bay}`} icon={HardDriveIcon} aside={d.status ? <StatusChip tone={tone}>{d.status}</StatusChip> : null}>
      <p className="truncate text-[16px] font-semibold">{[d.brand, d.model].filter(Boolean).join(' ') || 'Disk'}</p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
        {facts
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-muted">{k}</dt>
              <dd className="truncate font-medium">{v}</dd>
            </div>
          ))}
      </dl>
    </Card>
  );
}

export default function NasTab({ nas }: { nas: NasHome }) {
  const { model: m, history, loadingHistory, press, choose } = nas;
  const [ask, setAsk] = useState<Ask | null>(null);
  const b = m.buttons;
  const actions: Ask[] = [
    b.wake && { id: b.wake, title: 'Wake the NAS?', body: 'Sends a wake-on-LAN packet to the NAS.', label: 'Wake', icon: SunriseIcon },
    b.adopt && { id: b.adopt, title: 'Adopt the stand-alone disks?', body: 'The NAS takes in disks that are not in a pool yet.', label: 'Adopt disks', icon: Add01Icon },
    b.reboot && { id: b.reboot, title: 'Restart the NAS?', body: 'Its shares and apps stop until it is back, usually a few minutes.', label: 'Restart', icon: Refresh01Icon },
    b.shutdown && { id: b.shutdown, title: 'Shut the NAS down?', body: 'It stays off until you start it on the NAS or wake it from here.', label: 'Shut down', icon: PowerIcon, danger: true }
  ].filter((a): a is Ask => !!a);
  const facts = [
    m.status && <Fact key="st" icon={ServerStack01Icon} label="Status" value={m.status} sub={m.message} />,
    m.runtime && <Fact key="rt" icon={Clock01Icon} label="Running for" value={m.runtime} sub={m.lastBoot ? `Booted ${m.lastBoot}` : undefined} />,
    m.temp != null && <Fact key="tp" icon={ThermometerIcon} label="Temperature" value={`${m.temp.toFixed(0)} °C`} sub={m.tempMessage} />,
    m.serial && <Fact key="sn" icon={InformationCircleIcon} label="Serial" value={m.serial} />
  ].filter(Boolean);
  const specs = [m.cpuModel, [m.cores && `${m.cores} cores`, m.threads && `${m.threads} threads`].filter(Boolean).join(' · '), m.speed].filter(Boolean);
  const live = { net: [m.net.down, m.net.up], disk: [m.disk.read, m.disk.write], vol: [m.volumeRate.read, m.volumeRate.write] };

  return (
    <div className="flex flex-col gap-7">
      <Section id="nas-overview" title={m.name || 'NAS'} summary={[m.model, m.os].filter(Boolean).join(' · ')} icon={DatabaseIcon} aside={m.status ? <StatusChip tone={wordTone(m.status)}>{m.status}</StatusChip> : null}>
        {facts.length ? <div className="grid grid-cols-2 gap-3 @[720px]:grid-cols-4">{facts}</div> : null}
        <div className="grid gap-3 @[860px]:grid-cols-[7fr_5fr]">
          {m.cpu != null || m.ram != null ? (
            <Card title="Processor and memory" icon={CpuIcon}>
              <div className="grid grid-cols-3 gap-2">
                <Gauge value={m.cpu} text={`${(m.cpu ?? 0).toFixed(0)}%`} label="Processor" icon={CpuIcon} warn={60} bad={85} />
                <Gauge value={m.temp != null ? (m.temp / 90) * 100 : null} text={`${(m.temp ?? 0).toFixed(0)}°C`} label="Temperature" icon={ThermometerIcon} warn={66} bad={83} />
                <Gauge value={m.ram} text={`${(m.ram ?? 0).toFixed(0)}%`} label="Memory" icon={RamMemoryIcon} warn={70} bad={90} />
              </div>
              {specs.length ? <p className="truncate text-[13px] text-muted">{specs.join(' · ')}</p> : null}
              <Legend items={[['Used', m.ramUsed], ['Free', m.ramFree], ['Cache', m.ramCache], ['Total', m.ramTotal]].filter(([, v]) => v).map(([label, value], i) => ({ label, value, color: ['var(--accent)', 'var(--default)', 'var(--warning)', 'var(--muted)'][i] }))} />
            </Card>
          ) : null}
          <Card title="Fans and power" icon={Fan01Icon}>
            <Legend items={[['Fans', m.fans.overall], ['Processor fan', m.fans.cpu], ['Case fan', m.fans.device]].filter(([, v]) => v).map(([label, value]) => ({ label, value, color: 'var(--success)' }))} />
            {m.fanMode ? <Mode label="Fan mode" icon={Fan01Icon} sel={m.fanMode} choose={choose} /> : null}
            {m.powerMode ? <Mode label="Power mode" icon={DashboardSpeed01Icon} sel={m.powerMode} choose={choose} /> : null}
            {actions.length ? (
              <div className="flex flex-wrap gap-2 border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] pt-3">
                {actions.map((a) => (
                  <Button key={a.id} size="sm" variant={a.danger ? 'danger-soft' : 'secondary'} className="gap-1.5 rounded-full" onPress={() => setAsk(a)}>
                    <HugeiconsIcon icon={a.icon} size={15} />
                    {a.label}
                  </Button>
                ))}
              </div>
            ) : null}
          </Card>
        </div>
        <div className="grid gap-3 @[1000px]:grid-cols-3">
          {(Object.keys(RATES) as (keyof typeof RATES)[]).map((k) => {
            const r = RATES[k];
            const lines = r.lines.map(([key, label], i) => ({ key, label, color: LINE_COLORS[i] }));
            const data = history.map((p) => ({ label: timeLabel(p.date), values: Object.fromEntries(lines.map((l) => [l.key, p.values[l.key]])) }));
            const drawn = data.some((d) => lines.some((l) => d.values[l.key] != null));
            return (
              <Card key={k} title={r.title} icon={r.icon}>
                <Legend items={lines.map((l, i) => ({ label: l.label, value: live[k][i] || '—', color: l.color }))} />
                {drawn ? <LineChart data={data} series={lines} ariaLabel={`${r.title} history`} /> : <NoHistory loading={loadingHistory} height={110} />}
              </Card>
            );
          })}
        </div>
      </Section>

      {m.pool || m.volume ? (
        <Section id="nas-storage" title="Storage" summary={m.pool ? [m.pool.name, m.pool.level, m.pool.disks && `${m.pool.disks} disks`].filter(Boolean).join(' · ') : undefined} icon={DatabaseIcon}>
          <div className="grid gap-3 @[640px]:grid-cols-2">
            {m.pool?.usedPct != null ? (
              <UsageCard title="Storage pool" icon={DatabaseIcon} percent={m.pool.usedPct} used={m.pool.used} free={m.pool.free} total={m.pool.total} warn={80} bad={95} words={['Healthy', 'Filling', 'Nearly full']} chip={m.pool.status ? <StatusChip tone={wordTone(m.pool.status)}>{m.pool.status}</StatusChip> : undefined} />
            ) : null}
            {m.volume ? (
              m.volume.usedPct != null ? (
                <UsageCard title={m.volume.name || 'Volume'} icon={HardDriveIcon} percent={m.volume.usedPct} used={m.volume.used} free={m.volume.available} total={m.volume.total} warn={80} bad={95} words={['Healthy', 'Filling', 'Nearly full']} chip={m.volume.health || m.volume.status ? <StatusChip tone={wordTone(m.volume.health || m.volume.status)}>{m.volume.health || m.volume.status}</StatusChip> : undefined}>
                  <Legend items={[['Filesystem', m.volume.filesystem], ['Busy', m.volume.utilization != null ? `${m.volume.utilization.toFixed(0)}%` : ''], ['Read', m.volume.readIops], ['Write', m.volume.writeIops]].filter(([, v]) => v).map(([label, value]) => ({ label, value, color: 'var(--accent)' }))} />
                </UsageCard>
              ) : null
            ) : null}
          </div>
        </Section>
      ) : null}

      {m.disks.length ? (
        <Section id="nas-disks" title="Disks" summary={`${m.disks.length} in the bays`} icon={HardDriveIcon}>
          <div className="grid gap-3 @[640px]:grid-cols-2 @[1100px]:grid-cols-3">
            {m.disks.map((d) => (
              <DiskCard key={d.bay} d={d} />
            ))}
          </div>
        </Section>
      ) : null}

      <AlertDialog.Backdrop isOpen={ask !== null} onOpenChange={(open) => !open && setAsk(null)}>
        <AlertDialog.Container size="sm">
          <AlertDialog.Dialog className="pro" data-page="system">
            <AlertDialog.Header>
              <AlertDialog.Icon status={ask?.danger ? 'danger' : 'warning'} />
              <AlertDialog.Heading>{ask?.title}</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body>
              <p className="text-sm">{ask?.body}</p>
            </AlertDialog.Body>
            <AlertDialog.Footer className="gap-2">
              <Button size="sm" variant="tertiary" className="gap-1.5" onPress={() => setAsk(null)}>
                <HugeiconsIcon icon={Cancel01Icon} size={15} />
                Cancel
              </Button>
              <Button
                size="sm"
                variant={ask?.danger ? 'danger' : 'primary'}
                className="gap-1.5"
                onPress={() => {
                  if (ask) press(ask.id);
                  setAsk(null);
                }}
              >
                {ask ? <HugeiconsIcon icon={ask.icon} size={15} /> : null}
                {ask?.label}
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </div>
  );
}
