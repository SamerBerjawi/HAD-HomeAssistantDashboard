/**
 * The System page's Home Assistant host tab, from studio batch 3 (owner, 2026-11-28: B, A, C, A):
 * the machine overview, processor gauges with the load chart, memory and disk with their trend,
 * and the throughput and packets charts. Charts read the recorder; a part without its sensor is
 * left out.
 */
import { useMemo } from 'react';
import { ArrowDataTransferVerticalIcon, CpuIcon, RamMemoryIcon, ServerStack01Icon } from '@hugeicons/core-free-icons';
import type { SystemHostMetrics, SystemTimeseriesPoint } from '@/hooks/useSystemMetrics';
import type { HostPart } from '../../hooks/useSystemHost';
import { Section, StatusChip } from './systemKit';
import { hostLines, type HostView } from './studio/hostSamples';
import { CpuGauges, OverviewMachine } from './studio/HostCpuConcepts';
import { NetCharts, SpaceTrend } from './studio/HostResourceConcepts';

export default function HostTab({ m, history, has, loadingHistory, live }: { m: SystemHostMetrics; history: SystemTimeseriesPoint[]; has: Record<HostPart, boolean>; loadingHistory: boolean; live: boolean }) {
  const h: HostView = useMemo(() => ({ m, has, history: hostLines(history), loading: loadingHistory }), [m, has, history, loadingHistory]);
  return (
    <div className="flex flex-col gap-7">
      <Section id="host-overview" title="Host" summary="Home Assistant’s own machine" icon={ServerStack01Icon} aside={<StatusChip tone="success">{live ? 'Live' : 'Demo'}</StatusChip>}>
        <OverviewMachine h={h} />
      </Section>
      {has.cpu || has.temp || has.load ? (
        <Section id="host-cpu" title="Processor" summary="Use, temperature and load" icon={CpuIcon}>
          <CpuGauges h={h} />
        </Section>
      ) : null}
      {has.memory || has.disk ? (
        <Section id="host-storage" title="Memory and disk" icon={RamMemoryIcon}>
          <SpaceTrend h={h} />
        </Section>
      ) : null}
      {has.network || has.packets ? (
        <Section id="host-network" title="Network" summary="end0" icon={ArrowDataTransferVerticalIcon}>
          <NetCharts h={h} />
        </Section>
      ) : null}
    </div>
  );
}
