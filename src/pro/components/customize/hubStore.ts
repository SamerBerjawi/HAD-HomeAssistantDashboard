/**
 * The Customize hub's state (docs/pro-ui/CUSTOMIZE.md): open or not, which view, and the "This page" slot
 * that the mounted page fills through `HubPortal`.
 */
import { createContext } from 'react';
import { create } from 'zustand';

export type HubView = 'home' | 'here' | 'pages' | 'rooms' | 'entities' | 'look' | 'sync' | `room:${string}` | `entity:${string}`;

interface HubState {
  open: boolean;
  view: HubView;
  trail: HubView[];
  slot: HTMLElement | null;
  /** Opens the hub; from a page's own button it starts on that page's options. */
  openHub: (view?: HubView) => void;
  go: (view: HubView) => void;
  back: () => void;
  close: () => void;
  setSlot: (el: HTMLElement | null) => void;
  /** At Home Cards: the card that draws the hub (many cards share this store; one drawer). */
  host: string | null;
}

export const useHub = create<HubState>((set) => ({
  open: false,
  view: 'home',
  trail: [],
  slot: null,
  host: null,
  openHub: (view = 'home') => set({ open: true, view, trail: view === 'home' ? [] : ['home'] }),
  go: (view) => set((s) => ({ view, trail: [...s.trail, s.view] })),
  back: () => set((s) => (s.trail.length ? { view: s.trail[s.trail.length - 1], trail: s.trail.slice(0, -1) } : { open: false })),
  close: () => set({ open: false }),
  setSlot: (slot) => set((s) => (s.slot === slot ? s : { slot }))
}));

export const openCustomize = (view?: HubView) => useHub.getState().openHub(view);

/** At Home Cards: a page card (or an open room pop-up) offers to draw the hub; the first one mounted does. */
export function claimHubHost(id: string) {
  if (!useHub.getState().host) useHub.setState({ host: id });
  return () => {
    if (useHub.getState().host === id) useHub.setState({ host: null });
  };
}

/** At Home Cards: the card a HubPortal belongs to, so only the hub's own card fills "This page" (null in HAD). */
export const HubScope = createContext<string | null>(null);

/** At Home Cards: touching a page card makes it the hub's card, unless the hub is open. */
export function takeHubHost(id: string) {
  const s = useHub.getState();
  if (!s.open && s.host !== id) useHub.setState({ host: id });
}
