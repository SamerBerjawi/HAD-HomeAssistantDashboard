/**
 * The System page's Home Assistant host tab: the classic HostMonitorTab's sections in their order
 * (overview, CPU and load, memory beside disk, network) as pro cards, on the System Monitor
 * sensors that exist. Charts read the recorder's history; a section without its sensor is left out.
 */
import { useState } from 'react';
import { ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowDataTransferVerticalIcon,
  ChartLineData01Icon,
  Clock01Icon,
  CpuIcon,
  GlobalIcon,
  HardDriveIcon,
  LayoutGridIcon,
  PackageIcon,
  RamMemoryIcon,
  ServerStack01Icon,
  ThermometerIcon,
  Analytics01Icon
} from '@hugeicons/core-free-icons';
import type { SystemHostMetrics, SystemTimeseriesPoint } from '@/hooks/useSystemMetrics';
import { ArcGauge } from '../../ui/bklit/GaugeChart';
import { LineChart, type LineSeries } from '../../ui/bklit/LineChart';
import type { HostPart } from '../../hooks/useSystemHost';
import { Card, Fact, Legend, NoHistory, Section, StatusChip, TONE_COLOR, UsageCard, timeLabel, toneOf } from './systemKit';

type Key = keyof Omit<SystemTimeseriesPoint, 'date'>;
const LOADS: (LineSeries & { key: Key; value: (m: SystemHostMetrics) => number })[] = [
  { key: 'load1m', label: '1 min', color: 'var(--accent)', value: (m) => m.load1m },
  { key: 'load5m', label: '5 min', color: 'var(--warning)', value: (m) => m.load5m },
  { key: 'load15m', label: '15 min', color: 'var(--success)', value: (m) => m.load15m }
];
const series = (history: SystemTimeseriesPoint[], keys: Key[]) => history.map((p) => ({ label: timeLabel(p.date), values: Object.fromEntries(keys.map((k) => [k, Number.isFinite(p[k]) ? p[k] : null])) }));

function Chart({ history, lines, loading, label, format, height }: { history: SystemTimeseriesPoint[]; lines: (LineSeries & { key: Key })[]; loading: boolean; label: string; format?: (v: number) => string; height?: number }) {
  if (!history.length) return <NoHistory loading={loading} height={height} />;
  return <LineChart data={series(history, lines.map((l) => l.key))} series={lines} ariaLabel={label} formatValue={format} height={height} />;
}

export default function HostTab({ m, history, has, loadingHistory, live }: { m: SystemHostMetrics; history: SystemTimeseriesPoint[]; has: Record<HostPart, boolean>; loadingHistory: boolean; live: boolean }) {
  const [split, setSplit] = useState(false);
  const cpuTone = toneOf(m.cpuUsage, 60, 85);
  const tempTone = toneOf(m.cpuTemp, 60, 75);
  const unit = (v: number, u: string) => `${v.toFixed(1)} ${u}`;
  const facts = [
    has.uptime && <Fact key="up" icon={Clock01Icon} label="Up since" value={m.uptime} />,
    has.ip && <Fact key="ip" icon={GlobalIcon} label="IPv4 address" value={m.ipv4Address} sub="end0" />,
    has.cpu && <Fact key="cpu" icon={CpuIcon} label="Processor" value={`${m.cpuUsage.toFixed(0)}${m.cpuUsageUnit}`} />,
    has.memory && <Fact key="mem" icon={RamMemoryIcon} label="Memory" value={`${m.memoryUsagePercent.toFixed(0)}%`} />,
    has.disk && <Fact key="disk" icon={HardDriveIcon} label="Disk" value={`${m.diskUsagePercent.toFixed(0)}%`} />
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-7">
      <Section id="host-overview" title="Host" summary="Home Assistant’s own machine" icon={ServerStack01Icon} aside={<StatusChip tone="success">{live ? 'Live' : 'Demo'}</StatusChip>}>
        <div className="grid grid-cols-2 gap-3 @[560px]:grid-cols-3 @[900px]:grid-cols-5">{facts}</div>
      </Section>

      {has.cpu || has.temp || has.load ? (
        <Section id="host-cpu" title="Processor" summary="Use, temperature and load" icon={CpuIcon}>
          <div className="grid gap-3 @[860px]:grid-cols-[5fr_7fr]">
            {has.cpu || has.temp ? (
              <Card title="Right now" icon={CpuIcon}>
                <div className="grid grid-cols-2 gap-3">
                  {has.cpu ? (
                    <div className="@container flex w-full min-w-0 flex-col items-center gap-2">
                      <ArcGauge className="w-full" value={m.cpuUsage} centerText={`${m.cpuUsage.toFixed(0)}${m.cpuUsageUnit || '%'}`} label="Use" icon={CpuIcon} accentColor={TONE_COLOR[cpuTone]} />
                      <StatusChip tone={cpuTone}>{cpuTone === 'success' ? 'Optimal' : cpuTone === 'warning' ? 'Elevated' : 'High'}</StatusChip>
                    </div>
                  ) : null}
                  {has.temp ? (
                    <div className="@container flex w-full min-w-0 flex-col items-center gap-2">
                      <ArcGauge className="w-full" value={(m.cpuTemp / 90) * 100} centerText={`${m.cpuTemp.toFixed(0)}${m.cpuTempUnit || '°C'}`} label="Temperature" icon={ThermometerIcon} accentColor={TONE_COLOR[tempTone]} />
                      <StatusChip tone={tempTone}>{tempTone === 'success' ? 'Cool' : tempTone === 'warning' ? 'Warm' : 'Hot'}</StatusChip>
                    </div>
                  ) : null}
                </div>
              </Card>
            ) : null}
            {has.load ? (
              <Card
                title="Load averages"
                icon={ChartLineData01Icon}
                aside={
                  <ToggleButtonGroup aria-label="Load chart" size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([split ? 'split' : 'one'])} onSelectionChange={(k) => setSplit([...k][0] === 'split')}>
                    <ToggleButton id="one" className="gap-1 text-[13px]">
                      <HugeiconsIcon icon={Analytics01Icon} size={14} />
                      Together
                    </ToggleButton>
                    <ToggleButton id="split" className="gap-1 text-[13px]">
                      <HugeiconsIcon icon={LayoutGridIcon} size={14} />
                      Apart
                    </ToggleButton>
                  </ToggleButtonGroup>
                }
              >
                <Legend items={LOADS.map((l) => ({ label: l.label, value: l.value(m).toFixed(2), color: l.color }))} />
                {split ? (
                  <div className="grid gap-3 @[560px]:grid-cols-3">
                    {LOADS.map((l) => (
                      <div key={l.key} className="pro-soft rounded-[20px] px-2 pt-2">
                        <p className="px-2 text-[12px] font-medium text-muted">{l.label}</p>
                        <Chart history={history} lines={[l]} loading={loadingHistory} label={`${l.label} load`} format={(v) => v.toFixed(2)} height={120} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <Chart history={history} lines={LOADS} loading={loadingHistory} label="Load averages" format={(v) => v.toFixed(2)} />
                )}
              </Card>
            ) : null}
          </div>
        </Section>
      ) : null}

      {has.memory || has.disk ? (
        <Section id="host-storage" title="Memory and disk" icon={RamMemoryIcon}>
          <div className="grid gap-3 @[640px]:grid-cols-2">
            {has.memory ? (
              <UsageCard title="Memory" icon={RamMemoryIcon} percent={m.memoryUsagePercent} used={unit(m.memoryUsed, m.memoryUsedUnit)} free={unit(m.memoryFree, m.memoryFreeUnit)} total={m.memoryTotal ? unit(m.memoryTotal, m.memoryTotalUnit) : undefined} warn={70} bad={90} words={['Optimal', 'Elevated', 'Critical']} />
            ) : null}
            {has.disk ? (
              <UsageCard title="Disk" icon={HardDriveIcon} percent={m.diskUsagePercent} used={unit(m.diskUsed, m.diskUsedUnit)} free={unit(m.diskFree, m.diskFreeUnit)} total={m.diskTotal ? unit(m.diskTotal, m.diskTotalUnit) : undefined} warn={80} bad={95} words={['Healthy', 'Filling', 'Critical']} />
            ) : null}
          </div>
        </Section>
      ) : null}

      {has.network || has.packets ? (
        <Section id="host-network" title="Network" summary="end0" icon={ArrowDataTransferVerticalIcon}>
          <div className="grid gap-3 @[860px]:grid-cols-2">
            {has.network ? (
              <Card title="Throughput" icon={ArrowDataTransferVerticalIcon}>
                <Legend items={[{ label: 'In', value: `${m.networkInRate} ${m.networkInUnit}`, color: 'var(--accent)' }, { label: 'Out', value: `${m.networkOutRate} ${m.networkOutUnit}`, color: 'var(--warning)' }]} />
                <Chart history={history} lines={[{ key: 'networkInRate', label: 'In', color: 'var(--accent)' }, { key: 'networkOutRate', label: 'Out', color: 'var(--warning)' }]} loading={loadingHistory} label="Network throughput" />
              </Card>
            ) : null}
            {has.packets ? (
              <Card title="Packets" icon={PackageIcon}>
                <Legend items={[{ label: 'In', value: m.packetsIn.toLocaleString(), color: 'var(--success)' }, { label: 'Out', value: m.packetsOut.toLocaleString(), color: 'var(--warning)' }]} />
                <Chart history={history} lines={[{ key: 'packetsInRate', label: 'In', color: 'var(--success)' }, { key: 'packetsOutRate', label: 'Out', color: 'var(--warning)' }]} loading={loadingHistory} label="Network packets" format={(v) => Math.round(v).toLocaleString()} />
              </Card>
            ) : null}
          </div>
        </Section>
      ) : null}
    </div>
  );
}
