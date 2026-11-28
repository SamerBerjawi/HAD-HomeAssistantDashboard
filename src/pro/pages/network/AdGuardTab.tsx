/**
 * The Network page's AdGuard Home tab: the classic AdGuardTab's sections in their order (DNS
 * traffic, protection controls, query activity, threat protection, performance) as pro cards.
 * Traffic charts read the recorder through `fetchAdGuardStatistics`; none means "no history".
 */
import type { IconSvgElement } from '@hugeicons/react';
import { Baby01Icon, FilterIcon, Search01Icon, Shield01Icon, ShieldBlockchainIcon, NoteIcon, Timer01Icon, Activity01Icon, Database01Icon, GlobalIcon } from '@hugeicons/core-free-icons';
import type { AdGuardTimeseriesPoint } from '@/types/network';
import { AreaChart } from '../../ui/bklit/AreaChart';
import type { NetworkHome } from '../../hooks/useNetworkHome';
import { Card, Fact, Legend, NoHistory, Section, StatusChip, ToggleRow, UsageGauge } from '../system/systemKit';

const count = (v: number | null) => (v == null ? '—' : Math.round(v).toLocaleString());
const POLICY_ICON: Record<string, IconSvgElement> = { filtering: FilterIcon, safe_browsing: ShieldBlockchainIcon, parental_control: Baby01Icon, safe_search: Search01Icon, query_log: NoteIcon };
const slotLabel = (d: Date, daily: boolean) => (daily ? d.toLocaleDateString([], { day: 'numeric', month: 'short' }) : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

export default function AdGuardTab({ net }: { net: NetworkHome }) {
  const a = net.adguard!;
  const daily = net.range !== '1D';
  const traffic: { key: keyof Omit<AdGuardTimeseriesPoint, 'date'>; label: string; value: number | null; icon: IconSvgElement; color: string }[] = [
    { key: 'totalQueries', label: 'DNS queries', value: a.total, icon: GlobalIcon, color: 'var(--accent)' },
    { key: 'blockedQueries', label: 'Blocked by filters', value: a.blocked, icon: FilterIcon, color: 'var(--danger)' },
    { key: 'safeBrowsingBlocked', label: 'Malware and phishing', value: a.safeBrowsing, icon: ShieldBlockchainIcon, color: 'var(--warning)' },
    { key: 'parentalBlocked', label: 'Adult sites', value: a.parental, icon: Baby01Icon, color: 'var(--warning)' }
  ];
  const allowed = a.total != null && a.blocked != null ? a.total - a.blocked : null;
  const on = a.protection?.on ?? true;

  return (
    <div className="flex flex-col gap-7">
      <Section id="adguard-traffic" title="DNS traffic" summary={daily ? 'Per day' : 'Per hour'} icon={GlobalIcon}>
        <div className="grid gap-3 @[640px]:grid-cols-2 @[1100px]:grid-cols-4">
          {traffic.map((t) => (
            <Card key={t.key} title={t.label} icon={t.icon}>
              <span className="font-semibold text-[24px] tabular-nums tracking-tight">{count(t.value)}</span>
              {net.adguardHistory.length ? (
                <AreaChart data={net.adguardHistory.map((p) => ({ label: slotLabel(p.date, daily), value: p[t.key] }))} height={96} showValueLabels={false} accentColor={t.color} formatValue={(v) => Math.round(v).toLocaleString()} ariaLabel={`${t.label} history`} />
              ) : (
                <NoHistory loading={net.loadingHistory} height={96} />
              )}
            </Card>
          ))}
        </div>
      </Section>

      {a.protection || a.policies.length ? (
        <Section id="adguard-protection" title="Protection" icon={Shield01Icon} aside={<StatusChip tone={on ? 'success' : 'danger'}>{on ? 'Protecting' : 'Off'}</StatusChip>}>
          <div className="grid gap-3 @[860px]:grid-cols-[5fr_7fr]">
            {a.protection ? (
              <Card title="Protection" icon={Shield01Icon}>
                <ToggleRow icon={Shield01Icon} label="AdGuard protection" sub={on ? 'Filtering DNS for the whole network' : 'Every request goes through unfiltered'} on={on} onChange={(v) => net.toggle(a.protection!.entityId, v)} />
              </Card>
            ) : null}
            {a.policies.length ? (
              <Card title="Policies" icon={FilterIcon}>
                <div className="grid @[520px]:grid-cols-2 gap-x-6">
                  {a.policies.map((p) => (
                    <ToggleRow key={p.entityId} icon={POLICY_ICON[p.key] ?? FilterIcon} label={p.label} sub={p.on ? 'On' : 'Off'} on={p.on} onChange={(v) => net.toggle(p.entityId, v)} disabled={!on && p.key !== 'query_log'} />
                  ))}
                </div>
              </Card>
            ) : null}
          </div>
        </Section>
      ) : null}

      {a.total != null || a.ratio != null ? (
        <Section id="adguard-activity" title="Query activity" icon={Activity01Icon}>
          <Card>
            <div className="grid items-center gap-4 @[640px]:grid-cols-[220px_1fr]">
              {a.ratio != null ? (
                <div className="mx-auto w-full max-w-[220px]">
                  {/* A higher block share is not a fault: the gauge stays green up to the ratio's usual range. */}
                  <UsageGauge value={a.ratio} text={`${a.ratio.toFixed(1)}%`} label="Blocked" icon={FilterIcon} warn={40} bad={70} />
                </div>
              ) : null}
              <div className="grid grid-cols-3 gap-3">
                <Fact icon={GlobalIcon} label="Total" value={count(a.total)} />
                <Fact icon={Shield01Icon} label="Allowed" value={count(allowed)} />
                <Fact icon={FilterIcon} label="Blocked" value={count(a.blocked)} />
              </div>
            </div>
          </Card>
        </Section>
      ) : null}

      {a.safeBrowsing != null || a.parental != null || a.safeSearches != null ? (
        <Section id="adguard-threats" title="Threat protection" icon={ShieldBlockchainIcon}>
          <div className="grid grid-cols-1 gap-3 @[640px]:grid-cols-3">
            {a.safeBrowsing != null ? <Fact icon={ShieldBlockchainIcon} label="Malware and phishing blocked" value={count(a.safeBrowsing)} /> : null}
            {a.parental != null ? <Fact icon={Baby01Icon} label="Adult sites blocked" value={count(a.parental)} /> : null}
            {a.safeSearches != null ? <Fact icon={Search01Icon} label="Safe searches enforced" value={count(a.safeSearches)} /> : null}
          </div>
        </Section>
      ) : null}

      {a.rules != null || a.speed != null ? (
        <Section id="adguard-performance" title="Performance" icon={Timer01Icon}>
          <div className="grid gap-3 @[640px]:grid-cols-2">
            {a.rules != null ? (
              <Card title="Filter rules" icon={Database01Icon}>
                <span className="text-[28px] font-semibold tabular-nums tracking-tight">{count(a.rules)}</span>
                <span className="text-[13px] text-muted">rules across your block lists</span>
              </Card>
            ) : null}
            {a.speed != null ? (
              <Card title="Processing speed" icon={Timer01Icon} aside={<StatusChip tone={a.speed < 50 ? 'success' : a.speed < 150 ? 'warning' : 'danger'}>{a.speed < 50 ? 'Fast' : a.speed < 150 ? 'Slow' : 'Very slow'}</StatusChip>}>
                <span className="text-[28px] font-semibold tabular-nums tracking-tight">
                  {a.speed.toFixed(1)} <span className="text-[16px] font-normal text-muted">{a.speedUnit}</span>
                </span>
                <Legend items={[{ label: 'Average time to answer a DNS request', color: 'var(--accent)' }]} />
              </Card>
            ) : null}
          </div>
        </Section>
      ) : null}
    </div>
  );
}
