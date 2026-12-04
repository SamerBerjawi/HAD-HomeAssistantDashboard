/**
 * Declarative registry of all HAD Pro UI Design Studios (dev-only).
 * Adding a studio for any future Pro page is a one-entry addition here;
 * StudioHub and StudioNavBar render directly from this list.
 */
import type { IconSvgElement } from '@hugeicons/react';
import { FavouriteIcon, FlashIcon, GridViewIcon, Home01Icon, PaintBoardIcon, Shield01Icon, Car01Icon, MusicNote01Icon, RoboticIcon, ServerStack01Icon } from '@hugeicons/core-free-icons';

export type StudioId = 'widgets' | 'areas' | 'rooms' | 'security' | 'energy' | 'mobility' | 'vehicles' | 'media' | 'vacuums' | 'system' | 'health';

export interface StudioEntry {
  id: StudioId;
  title: string;
  shortTitle: string;
  subtitle: string;
  query: string;
  icon: IconSvgElement;
  pageAccent: 'overview' | 'rooms' | 'energy' | 'security' | 'media' | 'mobility' | 'vacuums' | 'system' | 'health';
  status: 'Shipped' | 'In review' | 'Redesigning';
  statusTone: 'success' | 'accent' | 'warning';
  highlights: string[];
}

export const STUDIOS: readonly StudioEntry[] = [
  {
    id: 'widgets',
    title: 'Widgets Studio',
    shortTitle: 'Widgets',
    subtitle: 'Overview dashboard cards: Weather, Climate, Lights, Locks, Cameras, Car, and compact Energy cards across phone & wide sizes.',
    query: 'widgets',
    icon: PaintBoardIcon,
    pageAccent: 'overview',
    status: 'Shipped',
    statusTone: 'success',
    highlights: ['20 widget families', 'Small / Tall / Wide / Large', 'Light + Dark states']
  },
  {
    id: 'areas',
    title: 'Areas Studio',
    shortTitle: 'Areas',
    subtitle: 'Single-entity tiles for room & floor pages: climate, lighting, covers, media, locks, fans, vacuums, and live interactions.',
    query: 'areas',
    icon: GridViewIcon,
    pageAccent: 'rooms',
    status: 'Shipped',
    statusTone: 'success',
    highlights: ['Batch 1–6 tile types', 'Live simulated HA controls', 'Full Area page simulator']
  },
  {
    id: 'rooms',
    title: 'Rooms Studio',
    shortTitle: 'Rooms',
    subtitle: 'Floor-grouped room cards and explorer headings: compare Calm Editorial, Atmospheric, Precision, and Soft Blend directions.',
    query: 'rooms',
    icon: Home01Icon,
    pageAccent: 'rooms',
    status: 'Shipped',
    statusTone: 'success',
    highlights: ['Designs A / B / C / D', '375–1920 px widths', 'Live room service mocks']
  },
  {
    id: 'security',
    title: 'Security Studio',
    shortTitle: 'Security',
    subtitle: 'Security page, restarted from zero: the brief, then concepts per section on mock home states.',
    query: 'security',
    icon: Shield01Icon,
    pageAccent: 'security',
    status: 'Redesigning',
    statusTone: 'warning',
    highlights: ['Restarted 2026-11-26', 'Brief first']
  },
  {
    id: 'energy',
    title: 'Energy Studio',
    shortTitle: 'Energy',
    subtitle: 'Energy page, restarted from zero: live power first, then three whole-page directions on sample homes.',
    query: 'energy',
    icon: FlashIcon,
    pageAccent: 'energy',
    status: 'Redesigning',
    statusTone: 'warning',
    highlights: ['Approved and built 2026-11-26', 'Live on HA data']
  },
  {
    id: 'mobility',
    title: 'Mobility Studio',
    shortTitle: 'Mobility',
    subtitle: 'Mobility page, restarted from zero: “Ready to go?” first, any make through one vehicle model, three whole-page directions.',
    query: 'mobility',
    icon: Car01Icon,
    pageAccent: 'mobility',
    status: 'Redesigning',
    statusTone: 'warning',
    highlights: ['Restarted 2026-11-26', 'Round 1: page direction']
  },
  {
    id: 'vehicles',
    title: 'Vehicle Tiles Studio',
    shortTitle: 'Vehicles',
    subtitle: 'The Mobility page in the Room page’s layout: each part of a vehicle as a tile, three concepts each, batch by batch.',
    query: 'vehicles',
    icon: Car01Icon,
    pageAccent: 'mobility',
    status: 'In review',
    statusTone: 'accent',
    highlights: ['Started 2026-11-27', 'Batch 1: Energy']
  },
  {
    id: 'media',
    title: 'Media Studio',
    shortTitle: 'Media',
    subtitle: 'Media page, restarted from zero: like Spotify or Apple Music. Player and library, art-tinted Now Playing, mini bar, shelves, speaker picker.',
    query: 'media',
    icon: MusicNote01Icon,
    pageAccent: 'media',
    status: 'Redesigning',
    statusTone: 'warning',
    highlights: ['Restarted 2026-11-27', 'Round 1: page direction']
  },
  {
    id: 'vacuums',
    title: 'Vacuum Tiles Studio',
    shortTitle: 'Vacuums',
    subtitle: 'The Vacuums page in the Room page’s layout: robots and sticks of any make, each part a tile, three concepts each.',
    query: 'vacuums',
    icon: RoboticIcon,
    pageAccent: 'vacuums',
    status: 'In review',
    statusTone: 'accent',
    highlights: ['Started 2026-11-28', 'Batch 1: Robot · Batch 2: Stick']
  },
  {
    id: 'system',
    title: 'System & Network Studio',
    shortTitle: 'System',
    subtitle: 'The System and Network pages with everything classic shows: host, NAS, router, AdGuard and speed test, section by section, three full-width concepts each.',
    query: 'system',
    icon: ServerStack01Icon,
    pageAccent: 'system',
    status: 'In review',
    statusTone: 'accent',
    highlights: ['Started 2026-11-28', 'Batch 1: NAS storage']
  },
  {
    id: 'health',
    title: 'Health Studio',
    shortTitle: 'Health',
    subtitle: 'The Health page on the iPhone’s sensors: a Today summary with HAD’s own scores, then Activity, Heart and Body, section by section.',
    query: 'health',
    icon: FavouriteIcon,
    pageAccent: 'health',
    status: 'In review',
    statusTone: 'accent',
    highlights: ['Started 2026-11-29', 'Batch 1: Today']
  }
];

export const studioUrl = (id?: StudioId): string => (id ? `?studio=${id}` : '?studio');
