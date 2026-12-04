/**
 * A page puts its own options into the Customize hub's "This page" view: the children render in the page's
 * tree (its state and editors), inside the hub's drawer. ProSheets inside show as plain sections.
 */
import { useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { SheetEmbedded } from '../ProSheet';
import { HubScope, useHub } from './hubStore';

export function HubPortal({ children }: { children: ReactNode }) {
  const scope = useContext(HubScope);
  const slot = useHub((s) => (s.open && s.view === 'here' && (scope === null || s.host === scope) ? s.slot : null));
  return slot ? createPortal(<SheetEmbedded.Provider value>{children}</SheetEmbedded.Provider>, slot) : null;
}
