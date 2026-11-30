/**
 * The Network page's AdGuard Home tab, from studio batch 5 (owner, 2026-11-28: C, A, B, A): the share blocked as the
 * standard dial with the protection switch, classic's four traffic charts, a tile per policy with what it caught, and
 * the filter lists with well-known lists to add. Turning protection or the query log off and every list change ask
 * first. AdGuard's numbers are rolling totals over its last 24 hours.
 */
import { useMemo } from 'react';
import { Database01Icon, FilterIcon, GlobalIcon, Shield01Icon } from '@hugeicons/core-free-icons';
import type { NetworkHome } from '../../hooks/useNetworkHome';
import { Section, type Part } from '../system/systemKit';
import type { AdGuardView } from '../system/studio/netSamples';
import { OverviewGauge, TrafficCards } from '../system/studio/AdGuardTrafficConcepts';
import { ListsSuggested, PoliciesTiles } from '../system/studio/AdGuardPolicyConcepts';

export function useAdGuardParts({ net }: { net: NetworkHome }): Part[] {
  const a = net.adguard;
  // Read only once the guard below has the model.
  const v = useMemo(
    () => ({ a, history: net.adguardHistory, loading: net.loadingHistory, act: { toggle: net.toggle, service: net.adguardService } }),
    [a, net.adguardHistory, net.loadingHistory, net.toggle, net.adguardService]
  ) as AdGuardView;
  if (!a) return [];
  return [
    { id: 'adguard-overview', title: 'Protection', node: (
      <Section id="adguard-overview" title="Protection" summary={a.version || undefined} icon={Shield01Icon}>
        <OverviewGauge a={v} />
      </Section>
    ) },
    { id: 'adguard-traffic', title: 'DNS traffic', node: (
      <Section id="adguard-traffic" title="DNS traffic" summary="Last 24 hours" icon={GlobalIcon}>
        <TrafficCards a={v} />
      </Section>
    ) },
    ...(a.policies.length ? [{ id: 'adguard-policies', title: 'Policies', node: (
      <Section id="adguard-policies" title="Policies" icon={FilterIcon}>
          <PoliciesTiles a={v} />
        </Section>
    ) }] : []),
    { id: 'adguard-lists', title: 'Filter lists', node: (
      <Section id="adguard-lists" title="Filter lists" icon={Database01Icon}>
        <ListsSuggested a={v} />
      </Section>
    ) }
  ];
}
