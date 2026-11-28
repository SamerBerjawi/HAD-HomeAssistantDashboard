/**
 * The Network page's speed test tab: the classic SpeedTestTab's sections in their order (overview,
 * history, bufferbloat and latency under load, plan compliance) as pro cards, on the Ookla speed
 * test sensors. History from the recorder through `fetchSpeedTestStatistics`; none means "no
 * history" (the classic tab drew made-up lines there).
 */
import { Button } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Activity01Icon, ArrowUpRight01Icon, Award01Icon, Download04Icon, GlobalIcon, PlayIcon, Router01Icon, Timer01Icon, Upload04Icon, Clock01Icon, DashboardSpeed01Icon } from '@hugeicons/core-free-icons';
import { LineChart } from '../../ui/bklit/LineChart';
import { goodZones } from '../../ui/bklit/GaugeChart';
import type { NetworkHome } from '../../hooks/useNetworkHome';
import { Card, Fact, Legend, NoHistory, Section, StatusChip, UsageGauge, type Tone } from '../system/systemKit';

const ms = (v: number | null) => (v == null ? '' : `${v.toFixed(v < 10 ? 1 : 0)} ms`);
const gradeTone = (g: string): Tone => (/^[AB]/i.test(g) ? 'success' : /^[CD]/i.test(g) ? 'warning' : 'danger');

export default function SpeedTestTab({ net }: { net: NetworkHome }) {
  const s = net.speed!;
  const daily = net.range !== '1D';
  const label = (d: Date) => (daily ? d.toLocaleDateString([], { day: 'numeric', month: 'short' }) : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  const rows = net.speedHistory.map((p) => ({ label: label(p.date), values: { down: p.downloadMbps || null, up: p.uploadMbps || null, ping: p.pingMs || null, jitter: p.jitterMs || null } }));
  const speed = (v: number | null) => (v == null ? '—' : `${v.toFixed(v < 100 ? 1 : 0)} ${s.unit}`);
  const facts = [
    s.ping != null && <Fact key="p" icon={Timer01Icon} label="Ping" value={ms(s.ping)} />,
    s.jitter != null && <Fact key="j" icon={Activity01Icon} label="Jitter" value={ms(s.jitter)} />,
    s.isp && <Fact key="i" icon={GlobalIcon} label="Provider" value={s.isp} />,
    s.server && <Fact key="s" icon={Router01Icon} label="Test server" value={s.server} />
  ].filter(Boolean);
  const plans = [
    { label: 'Download', pct: s.downloadPlan, speed: s.download, icon: Download04Icon },
    { label: 'Upload', pct: s.uploadPlan, speed: s.upload, icon: Upload04Icon }
  ].filter((p) => p.pct != null);

  return (
    <div className="flex flex-col gap-7">
      <Section
        id="speed-overview"
        title="Speed test"
        summary={s.lastTest ? `Last run ${s.lastTest}` : undefined}
        icon={DashboardSpeed01Icon}
        aside={
          <>
            {s.resultUrl ? (
              <Button size="sm" variant="ghost" className="gap-1.5 rounded-full" onPress={() => window.open(s.resultUrl, '_blank', 'noopener,noreferrer')}>
                <HugeiconsIcon icon={ArrowUpRight01Icon} size={15} />
                Result
              </Button>
            ) : null}
            {s.start ? (
              <Button size="sm" variant="secondary" className="gap-1.5 rounded-full" onPress={() => net.press(s.start!)}>
                <HugeiconsIcon icon={PlayIcon} size={15} />
                Run a test
              </Button>
            ) : null}
          </>
        }
      >
        <div className="grid gap-3 @[640px]:grid-cols-2">
          {[
            { label: 'Download', v: s.download, icon: Download04Icon, color: 'var(--accent)' },
            { label: 'Upload', v: s.upload, icon: Upload04Icon, color: 'var(--warning)' }
          ].map((x) => (
            <Card key={x.label} title={x.label} icon={x.icon}>
              <span className="text-[40px] font-light leading-none tracking-tight tabular-nums" style={{ color: x.color }}>
                {x.v == null ? '—' : x.v.toFixed(x.v < 100 ? 1 : 0)}
                <span className="ml-1.5 text-[17px] text-muted">{s.unit}</span>
              </span>
            </Card>
          ))}
        </div>
        {facts.length ? <div className="grid grid-cols-2 gap-3 @[900px]:grid-cols-4">{facts}</div> : null}
      </Section>

      <Section id="speed-history" title="History" summary={daily ? 'Per day' : 'Per hour'} icon={Clock01Icon}>
        <div className="grid gap-3 @[860px]:grid-cols-2">
          <Card title="Bandwidth" icon={Download04Icon}>
            <Legend items={[{ label: 'Download', value: speed(s.download), color: 'var(--accent)' }, { label: 'Upload', value: speed(s.upload), color: 'var(--warning)' }]} />
            {rows.length ? <LineChart data={rows} series={[{ key: 'down', label: 'Download', color: 'var(--accent)' }, { key: 'up', label: 'Upload', color: 'var(--warning)' }]} ariaLabel="Speed test bandwidth history" /> : <NoHistory loading={net.loadingHistory} />}
          </Card>
          <Card title="Latency" icon={Timer01Icon}>
            <Legend items={[{ label: 'Ping', value: ms(s.ping) || '—', color: 'var(--accent)' }, { label: 'Jitter', value: ms(s.jitter) || '—', color: 'var(--warning)' }]} />
            {rows.length ? <LineChart data={rows} series={[{ key: 'ping', label: 'Ping', color: 'var(--accent)' }, { key: 'jitter', label: 'Jitter', color: 'var(--warning)' }]} formatValue={(v) => `${v.toFixed(0)} ms`} ariaLabel="Speed test latency history" /> : <NoHistory loading={net.loadingHistory} />}
          </Card>
        </div>
      </Section>

      {s.grade || s.pingMin != null || s.jitterDown != null ? (
        <Section id="speed-bufferbloat" title="Latency under load" summary="Bufferbloat" icon={Activity01Icon}>
          <div className="grid gap-3 @[860px]:grid-cols-3">
            {s.grade ? (
              <Card title="Bufferbloat grade" icon={Award01Icon} aside={<StatusChip tone={gradeTone(s.grade)}>{gradeTone(s.grade) === 'success' ? 'Smooth calls and games' : gradeTone(s.grade) === 'warning' ? 'Some lag under load' : 'Lag under load'}</StatusChip>}>
                <span className="text-[48px] font-light leading-none">{s.grade}</span>
              </Card>
            ) : null}
            {s.pingMin != null || s.pingMax != null ? (
              <Card title="Ping spread" icon={Timer01Icon}>
                <Legend items={[['Lowest', s.pingMin], ['Average', s.ping], ['Highest', s.pingMax]].filter(([, v]) => v != null).map(([l, v], i) => ({ label: l as string, value: ms(v as number), color: ['var(--success)', 'var(--accent)', 'var(--warning)'][i] }))} />
              </Card>
            ) : null}
            {s.jitterDown != null || s.jitterUp != null ? (
              <Card title="Jitter under traffic" icon={Activity01Icon}>
                <Legend items={[['While downloading', s.jitterDown], ['While uploading', s.jitterUp]].filter(([, v]) => v != null).map(([l, v], i) => ({ label: l as string, value: ms(v as number), color: ['var(--accent)', 'var(--warning)'][i] }))} />
              </Card>
            ) : null}
          </div>
        </Section>
      ) : null}

      {plans.length ? (
        <Section id="speed-plan" title="Your plan" summary="Measured against the speed you pay for" icon={GlobalIcon}>
          <div className="grid gap-3 @[640px]:grid-cols-2">
            {plans.map((p) => {
              const pct = p.pct!;
              const plan = p.speed != null && pct > 0 ? p.speed / (pct / 100) : null;
              const tone: Tone = pct >= 80 ? 'success' : pct >= 50 ? 'warning' : 'danger';
              return (
                <Card key={p.label} title={p.label} icon={p.icon} aside={<StatusChip tone={tone}>{tone === 'success' ? 'As promised' : tone === 'warning' ? 'Below plan' : 'Far below plan'}</StatusChip>}>
                  <div className="mx-auto w-full max-w-[220px]">
                    <UsageGauge value={Math.min(100, pct)} text={`${pct.toFixed(0)}%`} label="of the plan" icon={p.icon} zones={goodZones(50, 80)} />
                  </div>
                  <Legend items={[{ label: 'Measured', value: speed(p.speed), color: 'var(--accent)' }, ...(plan ? [{ label: 'Plan', value: speed(plan), color: 'var(--muted)' }] : [])]} />
                </Card>
              );
            })}
          </div>
        </Section>
      ) : null}
    </div>
  );
}
