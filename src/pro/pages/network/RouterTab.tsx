/**
 * The Network page's TP-Link router tab, from studio batch 4 (owner, 2026-11-28: B, B, B, A and
 * "combine B and C", then "combine All clients with Who came and went"): the path from the
 * internet to your home, the mesh tree, a card per Wi-Fi network, then what needs attention and every
 * client with its lane from the recorder and the digest tiles (order: owner, 2026-11-29). Every block, reservation, restart and admin pause asks first.
 */
import { useMemo } from 'react';
import { HierarchyIcon, Router01Icon, UserGroupIcon, Wifi01Icon } from '@hugeicons/core-free-icons';
import type { NetworkHome } from '../../hooks/useNetworkHome';
import { Section, type Part } from '../system/systemKit';
import type { RouterView } from '../system/studio/routerSamples';
import { OverviewPath, WifiNetworks } from '../system/studio/RouterOverviewConcepts';
import { ClientsActivity, ClientsAttention } from '../system/studio/RouterClientConcepts';
import { MeshTree } from '../system/studio/RouterMeshConcepts';

export function useRouterParts({ net }: { net: NetworkHome }): Part[] {
  const r = net.router;
  // Read only once the guard below has the model.
  const v = useMemo(
    () => ({ r, presence: net.presence, loading: net.loadingHistory, act: { toggle: net.toggle, press: net.press, service: net.routerService, pauseForAdmin: net.pauseForAdmin } }),
    [r, net.presence, net.loadingHistory, net.toggle, net.press, net.routerService, net.pauseForAdmin]
  ) as RouterView;
  if (!r) return [];
  const online = r.clients.filter((c) => c.online).length;
  return [
    { id: 'router-overview', title: r.name, node: (
      <Section id="router-overview" title={r.name} summary={[r.model, r.firmware].filter(Boolean).join(' · ')} icon={Router01Icon}>
        <OverviewPath r={v} />
      </Section>
    ) },
    ...(r.mesh.length ? [{ id: 'router-mesh', title: 'Mesh', node: (
      <Section id="router-mesh" title="Mesh" summary={`${r.mesh.length} ${r.mesh.length === 1 ? 'unit' : 'units'}`} icon={HierarchyIcon}>
          <MeshTree r={v} />
        </Section>
    ) }] : []),
    ...(r.radios.length || r.dataFetching ? [{ id: 'router-wifi', title: 'Wi-Fi', node: (
      <Section id="router-wifi" title="Wi-Fi" summary={`${r.radios.filter((x) => x.on).length} of ${r.radios.length} radios on`} icon={Wifi01Icon}>
          <WifiNetworks r={v} />
        </Section>
    ) }] : []),
    ...(r.clients.length ? [{ id: 'router-clients', title: 'Clients', node: (
      <Section id="router-clients" title="Clients" summary={`${online} online`} icon={UserGroupIcon}>
          <ClientsAttention r={v} all={false} />
          <ClientsActivity r={v} />
        </Section>
    ) }] : [])
  ];
}
