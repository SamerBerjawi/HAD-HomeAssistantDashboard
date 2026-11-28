/**
 * Studio samples for the NAS storage concepts (dev only; the live page never shows them): a home
 * like the owner's (DXP4800 Plus, three 4 TB IronWolfs in RAID 5, one empty bay), a full NAS with
 * trouble (a failing disk, a hot one, a degraded pool, a nearly full volume) and a two-bay mirror
 * whose integration reports less. History is drawn here, smooth and repeatable.
 */
import type { LineDatum } from '../../../ui/bklit/LineChart';
import type { NasDisk, NasModel, NasStorageView } from '../../../lib/system/nas';

export type { NasStorageView };

const wave = (i: number, seed: number, base: number, amp: number) => Math.max(0, base + amp * Math.sin(i / 3 + seed) + (amp / 2) * Math.sin(i / 1.3 + seed * 2));
const slots = (n: number) => Array.from({ length: n }, (_, i) => `${String(Math.floor((i * 24) / n)).padStart(2, '0')}:00`);

function history(disks: NasDisk[], level: number) {
  const labels = slots(24);
  const diskHistory: Record<number, LineDatum[]> = {};
  for (const d of disks) diskHistory[d.bay] = labels.map((label, i) => ({ label, values: { read: d.sleep === 'True' ? 0 : +wave(i, d.bay, 18 * level, 14 * level).toFixed(1), write: d.sleep === 'True' ? 0 : +wave(i, d.bay + 5, 9 * level, 8 * level).toFixed(1) } }));
  const volumeHistory = labels.map((label, i) => ({ label, values: { read: +wave(i, 1, 42 * level, 30 * level).toFixed(1), write: +wave(i, 4, 20 * level, 16 * level).toFixed(1), rIops: Math.round(wave(i, 2, 900 * level, 600 * level)), wIops: Math.round(wave(i, 6, 420 * level, 300 * level)) } }));
  const rateHistory = labels.map((label, i) => ({ label, values: { netDown: +wave(i, 3, 8 * level, 7 * level).toFixed(1), netUp: +wave(i, 7, 2 * level, 2 * level).toFixed(1), diskRead: +wave(i, 1.5, 44 * level, 30 * level).toFixed(1), diskWrite: +wave(i, 4.5, 21 * level, 16 * level).toFixed(1), volRead: +wave(i, 1, 42 * level, 30 * level).toFixed(1), volWrite: +wave(i, 4, 20 * level, 16 * level).toFixed(1) } }));
  return { diskHistory, volumeHistory, rateHistory };
}

const disk = (bay: number, over: Partial<NasDisk>): NasDisk => ({
  bay,
  brand: 'Seagate',
  model: 'ST4000VN006-3CW104',
  status: 'Normal',
  size: '3.64 TB',
  type: 'HDD',
  serial: '',
  sleep: 'False',
  smart: 'Pass',
  smartLast: '2026-11-23 03:00',
  smartNext: '2026-11-30 03:00',
  hours: '16820 h',
  temperature: 36,
  utilization: 12,
  read: '4.1 MB/s',
  write: '1.2 MB/s',
  usedFor: 'pool1',
  slot: `ata${bay}`,
  iface: 'sata',
  powerOnCount: '18',
  readIops: '38 IOPS',
  writeIops: '21 IOPS',
  ...over
});

const base: NasModel = {
  name: 'NAS',
  model: 'DXP4800 Plus',
  os: 'UGOS Pro 1.6.0',
  serial: 'EC824JJ0000',
  owner: 'Home',
  type: 'Personal Cloud',
  bays: 4,
  status: 'Normal',
  message: 'The system is running normally',
  tempMessage: 'Normal',
  runtime: '41 days',
  lastBoot: '2026-10-18 09:12',
  cpu: 6,
  temp: 44,
  ram: 31,
  cpuModel: 'Intel Pentium Gold 8505',
  cores: '5',
  threads: '6',
  speed: '4.4 GHz',
  ramTotal: '8 GB',
  ramUsed: '2.5 GB',
  ramFree: '3.1 GB',
  ramCache: '2.4 GB',
  ramUsable: '5.5 GB',
  net: { down: '1.2 MB/s', up: '320 kB/s' },
  disk: { read: '12 MB/s', write: '3.6 MB/s' },
  volumeRate: { read: '11.8 MB/s', write: '3.4 MB/s' },
  fans: { overall: 'Normal', cpu: '1450 RPM', device: '980 RPM' },
  fanMode: { entityId: 'select.ugreen_nas_fan_mode', value: 'Standard', options: ['Quiet', 'Standard', 'Full Speed'] },
  powerMode: { entityId: 'select.ugreen_nas_power_mode', value: 'Balanced', options: ['Performance', 'Balanced', 'Power Saving'] },
  pool: { name: 'pool1', label: 'Storage Pool 1', available: '3.07 TB', level: 'RAID5', status: 'Normal', disks: '3', used: '4.21 TB', free: '3.07 TB', total: '7.28 TB', usedPct: 58 },
  volume: { name: 'volume1', label: 'Volume 1', hasCache: 'False', poolName: 'pool1', filesystem: 'btrfs', health: 'Normal', status: 'Mounted', used: '4.18 TB', available: '3.02 TB', total: '7.2 TB', usedPct: 58, utilization: 9, readIops: '412 IOPS', writeIops: '188 IOPS' },
  disks: [],
  buttons: { adopt: 'button.ugreen_nas_adopt_disk', reboot: 'button.ugreen_nas_reboot', shutdown: 'button.ugreen_nas_shutdown', wake: 'button.ugreen_nas_wake' }
};

export function nasSamples(): { id: string; label: string; v: NasStorageView }[] {
  const home = [
    disk(1, { serial: 'ZW636376', slot: 'ata1', temperature: 35, utilization: 31 }),
    disk(2, { serial: 'ZW636SXD', slot: 'ata4', temperature: 33, utilization: 32 }),
    disk(3, { serial: 'ZW64862W', slot: 'ata2', temperature: 38, utilization: 6, hours: '3843 h', powerOnCount: '5', smartLast: '' })
  ];
  const trouble = [
    disk(1, { model: 'WD Red Plus 8TB (WD80EFPX)', brand: 'Western Digital', size: '7.28 TB', serial: 'VGK3A1PD', temperature: 41, utilization: 58, hours: '22410 h', powerOnCount: '41' }),
    disk(2, { model: 'WD Red Plus 8TB (WD80EFPX)', brand: 'Western Digital', size: '7.28 TB', serial: 'VGK3B7QX', status: 'Warning', smart: 'Fail', temperature: 54, utilization: 91, hours: '31877 h', powerOnCount: '63', read: '62 MB/s', write: '48 MB/s' }),
    disk(3, { model: 'WD Red Plus 8TB (WD80EFPX)', brand: 'Western Digital', size: '7.28 TB', serial: 'VGK4C2RT', temperature: 47, utilization: 64, hours: '9120 h', powerOnCount: '12' }),
    disk(4, { model: 'Samsung 870 EVO 1TB', brand: 'Samsung', size: '931 GB', type: 'SSD', serial: 'S6PUNM0T', temperature: 31, utilization: 0, sleep: 'True', hours: '1200 h', powerOnCount: '9', usedFor: 'cache', read: '0 B/s', write: '0 B/s' })
  ];
  const mirror = [
    disk(1, { brand: 'Toshiba', model: 'N300 4TB (HDWG440)', serial: '', slot: '', iface: '', readIops: '', writeIops: '', powerOnCount: '', temperature: 39, utilization: 3 }),
    disk(2, { brand: 'Toshiba', model: 'N300 4TB (HDWG440)', serial: '', slot: '', iface: '', readIops: '', writeIops: '', powerOnCount: '', temperature: null, utilization: 0, sleep: 'True' })
  ];
  return [
    { id: 'home', label: 'Like yours · 3 of 4 bays', v: { nas: { ...base, disks: home }, ...history(home, 1) } },
    {
      id: 'trouble',
      label: 'Needs attention · 4 bays',
      v: {
        nas: {
          ...base,
          model: 'DXP4800 Plus',
          status: 'Warning',
          message: 'A disk reports a SMART failure',
          temp: 71,
          tempMessage: 'High',
          cpu: 88,
          ram: 93,
          ramUsed: '7.4 GB',
          ramFree: '0.2 GB',
          ramCache: '0.4 GB',
          ramUsable: '0.6 GB',
          fans: { overall: 'Fast', cpu: '3200 RPM', device: '2400 RPM' },
          fanMode: { ...base.fanMode!, value: 'Full Speed' },
          disks: trouble,
          pool: { ...base.pool!, level: 'RAID5', status: 'Degraded', disks: '3', used: '13.4 TB', free: '1.1 TB', available: '1.1 TB', total: '14.5 TB', usedPct: 92 },
          volume: { ...base.volume!, health: 'Degraded', hasCache: 'True', used: '13.3 TB', available: '1.0 TB', total: '14.3 TB', usedPct: 93, utilization: 72, readIops: '2140 IOPS', writeIops: '1310 IOPS' }
        },
        ...history(trouble, 3)
      }
    },
    {
      id: 'mirror',
      label: 'Two-bay mirror · less reported',
      v: {
        nas: {
          ...base,
          model: 'DXP2800',
          bays: 2,
          os: 'UGOS Pro 1.3.1',
          owner: '',
          type: '',
          lastBoot: '',
          tempMessage: '',
          cpuModel: 'Intel N100',
          cores: '4',
          threads: '4',
          speed: '',
          ramCache: '',
          ramUsable: '',
          fans: { overall: 'Normal', cpu: '', device: '' },
          fanMode: { ...base.fanMode!, options: [] },
          powerMode: null,
          buttons: { reboot: 'button.ugreen_nas_reboot', shutdown: 'button.ugreen_nas_shutdown' },
          disks: mirror,
          pool: { ...base.pool!, label: '', level: 'RAID1', disks: '2', used: '1.1 TB', free: '2.54 TB', available: '', total: '3.64 TB', usedPct: 30 },
          volume: { ...base.volume!, hasCache: '', poolName: '', used: '1.1 TB', available: '2.5 TB', total: '3.6 TB', usedPct: 30, utilization: null, readIops: '', writeIops: '' }
        },
        diskHistory: {},
        volumeHistory: [],
        rateHistory: []
      }
    }
  ];
}
