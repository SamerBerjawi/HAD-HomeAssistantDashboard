/**
 * HA's standard card actions (`tap_action`, `hold_action`, `double_tap_action`) on an entity card's
 * surface. HA's frontend runs them (`hass-action`): more-info, toggle, navigate, perform-action, url,
 * assist. Without them configured the tile keeps its own behaviour. Controls inside the tile (a
 * slider, a small button) keep theirs too.
 */
import { useRef, type PointerEvent as ReactPointerEvent, type SyntheticEvent } from 'react';

export type ActionConfig = { action?: string } & Record<string, unknown>;
export type CardActions = { tap_action?: ActionConfig; hold_action?: ActionConfig; double_tap_action?: ActionConfig };
type Kind = 'tap' | 'hold' | 'double_tap';

const HOLD_MS = 500;
const DOUBLE_MS = 250;
const TOGGLES = new Set(['light', 'switch', 'fan', 'input_boolean', 'cover', 'lock', 'media_player', 'climate', 'siren', 'humidifier']);
const CONTROL = '[data-tile-control], button, input, select, textarea, a[href], [role=button], [role=slider], [role=switch], [role=checkbox]';

export const ACTION_FIELDS = ['tap_action', 'hold_action', 'double_tap_action'] as const;

/** Throws when an action is not an object with an `action`, like HA's own cards. */
export function validateActions(config: Record<string, unknown>) {
  for (const field of ACTION_FIELDS) {
    const value = config[field];
    if (value != null && (typeof value !== 'object' || Array.isArray(value) || typeof (value as ActionConfig).action !== 'string')) throw Error(field + ' needs an action');
  }
}

/** A control inside the tile: interactive and clearly smaller than the card (the tile itself may be one big button). */
export function isInnerControl(target: Element | null, root: Element): boolean {
  const box = root.getBoundingClientRect();
  for (let el = target; el && el !== root; el = el.parentElement) {
    if (!el.matches(CONTROL)) continue;
    const r = el.getBoundingClientRect();
    if (r.width * r.height < 0.6 * box.width * box.height) return true;
  }
  return false;
}

export function useCardActions(entity: string | undefined, actions: CardActions) {
  const { tap_action, hold_action, double_tap_action } = actions;
  const state = useRef<{ hold?: number; held: boolean; tracking: boolean; lastTap?: number; single?: number }>({ held: false, tracking: false });
  if (!entity || !(tap_action || hold_action || double_tap_action)) return {};
  // Taps are ours once tap or double tap is set; with only hold set, a tap stays the tile's own.
  const ownsTap = Boolean(tap_action || double_tap_action);
  const config = {
    entity,
    tap_action: tap_action ?? { action: TOGGLES.has(entity.split('.')[0]) ? 'toggle' : 'more-info' },
    hold_action: hold_action ?? { action: 'none' },
    double_tap_action: double_tap_action ?? { action: 'none' }
  };
  const fire = (el: Element, action: Kind) => el.dispatchEvent(new CustomEvent('hass-action', { bubbles: true, composed: true, detail: { config, action } }));
  const skip = (e: SyntheticEvent) => isInnerControl(e.target as Element, e.currentTarget as Element);
  const stop = (e: SyntheticEvent) => {
    e.stopPropagation();
    e.preventDefault();
  };
  const s = state.current;
  return {
    onPointerDownCapture: (e: ReactPointerEvent) => {
      if (e.button !== 0 || skip(e)) return;
      s.tracking = true;
      s.held = false;
      window.clearTimeout(s.hold);
      const el = e.currentTarget;
      if (hold_action) s.hold = window.setTimeout(() => {
        s.held = true;
        fire(el, 'hold');
      }, HOLD_MS);
      if (ownsTap) e.stopPropagation();
    },
    onPointerUpCapture: (e: ReactPointerEvent) => {
      if (!s.tracking) return;
      s.tracking = false;
      window.clearTimeout(s.hold);
      if (s.held) return stop(e);
      if (!ownsTap) return;
      stop(e);
      const el = e.currentTarget;
      const now = Date.now();
      if (double_tap_action && s.lastTap && now - s.lastTap < DOUBLE_MS) {
        window.clearTimeout(s.single);
        s.lastTap = undefined;
        fire(el, 'double_tap');
      } else if (double_tap_action) {
        s.lastTap = now;
        s.single = window.setTimeout(() => fire(el, 'tap'), DOUBLE_MS);
      } else fire(el, 'tap');
    },
    onPointerCancelCapture: () => {
      s.tracking = false;
      window.clearTimeout(s.hold);
    },
    // The click after a hold, or after a tap we handled, must not reach the tile.
    onClickCapture: (e: SyntheticEvent) => {
      if ((s.held || ownsTap) && !skip(e)) stop(e);
      s.held = false;
    },
    onContextMenuCapture: (e: SyntheticEvent) => {
      if (hold_action && !skip(e)) e.preventDefault();
    },
    onKeyDownCapture: (e: SyntheticEvent & { key?: string }) => {
      if (!ownsTap || skip(e) || (e.key !== 'Enter' && e.key !== ' ')) return;
      stop(e);
      fire(e.currentTarget as Element, 'tap');
    }
  };
}
