/**
 * The System page's UGreen NAS tab: the classic UgreenNasTab's sections in their order (overview,
 * storage pool, volume, disks), each built from the owner's System & Network studio picks
 * (2026-11-28) on what the UGreen NAS integration reports. Overview: the status line with the
 * NAS front, the processor and memory spec sheet, three throughput charts, the fan dials. Storage:
 * the pool Ring, volume Gauges, disk Sleds. Every power button asks first, as in classic.
 */
import { useState, type ReactNode } from 'react';
import { DatabaseIcon, HardDriveIcon } from '@hugeicons/core-free-icons';
import type { NasHome } from '../../hooks/useNasHome';
import type { NasStorageView } from '../../lib/system/nas';
import { Confirm, type Ask } from './pageStates';
import { Section, type Part } from './systemKit';
import { FansDials, ThroughputCards } from './studio/ActivityConcepts';
import { DisksSleds } from './studio/DiskConcepts';
import { ComputeSheet, StatusLine, nasActions } from './studio/OverviewConcepts';
import { PoolRing } from './studio/PoolConcepts';
import { VolumeGauges } from './studio/VolumeConcepts';

/** The NAS's parts, plus the confirm dialog its power buttons open (rendered once by the page). */
export function useNasParts({ nas }: { nas: NasHome }): { parts: Part[]; dialog: ReactNode } {
  const { model: m, press, choose } = nas;
  const [ask, setAsk] = useState<Ask | null>(null);
  // Every button asks first, as in classic.
  const v: NasStorageView = {
    ...nas.storage,
    act: {
      press: (id) => {
        const a = nasActions(m).find((x) => x.id === id);
        if (a) setAsk({ id, title: a.title, body: a.body, label: a.label, icon: a.icon, danger: a.danger });
      },
      choose
    }
  };

  const parts: Part[] = [
    { id: 'nas-overview', title: m.name || 'NAS', node: (
      <Section id="nas-overview" title={m.name || 'NAS'} summary={[m.model, m.os].filter(Boolean).join(' · ')} icon={DatabaseIcon}>
        <StatusLine v={v} />
        {m.cpu != null || m.ram != null ? <ComputeSheet v={v} /> : null}
        <ThroughputCards v={v} />
        {m.fanMode || m.powerMode || m.fans.cpu || m.fans.device ? <FansDials v={v} /> : null}
      </Section>
    ) },
    ...(m.pool ? [{ id: 'nas-pool', title: 'Storage pool', node: (
        <Section id="nas-pool" title="Storage pool" summary={[m.pool.name, m.pool.level].filter(Boolean).join(' · ')} icon={DatabaseIcon}>
          <PoolRing v={v} />
        </Section>
    ) }] : []),
    ...(m.volume ? [{ id: 'nas-volume', title: 'Volume', node: (
        <Section id="nas-volume" title="Volume" summary={[m.volume.filesystem, m.volume.total].filter(Boolean).join(' · ')} icon={HardDriveIcon}>
          <VolumeGauges v={v} />
        </Section>
    ) }] : []),
    ...(m.disks.length || m.bays ? [{ id: 'nas-disks', title: 'Disks', node: (
        <Section id="nas-disks" title="Disks" summary={`${m.disks.length}${m.bays ? ` of ${m.bays}` : ''} bays in use`} icon={HardDriveIcon}>
          <DisksSleds v={v} onAdopt={m.buttons.adopt ? () => v.act?.press(m.buttons.adopt!) : undefined} />
        </Section>
    ) }] : [])
  ];
  return { parts, dialog: <Confirm ask={ask} onClose={() => setAsk(null)} onConfirm={(a) => press(a.id)} page="system" /> };
}
