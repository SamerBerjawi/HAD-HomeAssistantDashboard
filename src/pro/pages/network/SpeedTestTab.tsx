/**
 * The Network page's speed test tab, from studio batch 6 (owner, 2026-11-28: C, A, a mix of A, B and C, A): the last
 * result as one line with Run a test (asked first), bandwidth and latency charts from the recorder, latency under
 * load (grade, the A+ to F scale, idle and loaded pings with jitter) and the share of your plan as dials. Parts the
 * integration doesn't report say how to turn them on.
 */
import { useMemo } from 'react';
import { Activity01Icon, Clock01Icon, DashboardSpeed01Icon, Settings02Icon } from '@hugeicons/core-free-icons';
import type { NetworkHome } from '../../hooks/useNetworkHome';
import { Section } from '../system/systemKit';
import type { SpeedView } from '../system/studio/netSamples';
import { HistoryCharts, OverviewLine } from '../system/studio/SpeedOverviewConcepts';
import { BloatMix, PlanGauges } from '../system/studio/SpeedLatencyConcepts';

export default function SpeedTestTab({ net }: { net: NetworkHome }) {
  const s = net.speed!;
  const v: SpeedView = useMemo(() => ({ s, history: net.speedHistory, loading: net.loadingHistory, act: { run: net.runTest } }), [s, net.speedHistory, net.loadingHistory, net.runTest]);
  return (
    <div className="flex flex-col gap-7">
      <Section id="speed-overview" title="Speed test" summary={s.isp || undefined} icon={DashboardSpeed01Icon}>
        <OverviewLine s={v} />
      </Section>
      <Section id="speed-history" title="History" summary="Hourly, from the recorder" icon={Clock01Icon}>
        <HistoryCharts s={v} />
      </Section>
      <Section id="speed-bufferbloat" title="Latency under load" summary="Bufferbloat" icon={Activity01Icon}>
        <BloatMix s={v} />
      </Section>
      <Section id="speed-plan" title="Your plan" summary="Measured against the speed you pay for" icon={Settings02Icon}>
        <PlanGauges s={v} />
      </Section>
    </div>
  );
}
