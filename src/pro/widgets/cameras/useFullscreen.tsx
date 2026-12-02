/**
 * Full screen for a camera card's picture (owner, 2026-12-02). The Fullscreen API where the browser has
 * it for an element; otherwise (iPhone, the iOS Companion app) the picture covers the viewport
 * (`fixed inset-0`). The same button leaves it, since there is no Esc key on a phone.
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { Button } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon, FullScreenIcon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';

export const GLASS_BUTTON = 'pro-touch-44 size-8 min-w-0 rounded-full bg-black/40 text-white ring-1 ring-white/20 backdrop-blur-md hover:bg-black/55';
/** Classes for the element that goes full screen when the API is missing. */
export const COVER = 'fixed inset-0 z-[2147483000] h-dvh w-dvw rounded-none bg-black';

export interface CameraFullscreen<T extends HTMLElement> {
  ref: RefObject<T | null>;
  active: boolean;
  enter: () => void;
  exit: () => void;
}

/** `onChange` runs when full screen starts or ends, however it ended (button, Esc, swipe). */
export function useCameraFullscreen<T extends HTMLElement>(onChange?: (active: boolean) => void): CameraFullscreen<T> {
  const ref = useRef<T>(null);
  const [active, setActive] = useState(false);
  const native = useRef(false);
  const latest = useRef(onChange);
  latest.current = onChange;

  const set = useCallback((next: boolean) => {
    setActive((was) => {
      if (was !== next) queueMicrotask(() => latest.current?.(next));
      return next;
    });
  }, []);

  // fullscreenchange bubbles out of shadow roots, so one listener on the document sees it; the element may mount later.
  useEffect(() => {
    const changed = () => {
      const el = ref.current;
      if (!el) return;
      const root = el.getRootNode() as Document | ShadowRoot;
      const shown = (root.fullscreenElement ?? document.fullscreenElement) === el;
      if (shown || native.current) {
        native.current = shown;
        set(shown);
      }
    };
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  }, [set]);

  // Esc closes the cover the way it closes the real thing.
  useEffect(() => {
    if (!active || native.current) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && set(false);
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [active, set]);

  const enter = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof el.requestFullscreen === 'function') {
      void el.requestFullscreen().then(
        () => {
          native.current = true;
          set(true);
        },
        () => set(true)
      );
    } else set(true);
  }, [set]);

  const exit = useCallback(() => {
    if (native.current && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    native.current = false;
    set(false);
  }, [set]);

  return { ref, active, enter, exit };
}

/** The corner button: Full screen, or Close while full screen. `className` places it. */
export function FullscreenButton({ name, fullscreen, className }: { name: string; fullscreen: Pick<CameraFullscreen<HTMLElement>, 'active' | 'enter' | 'exit'>; className?: string }) {
  return (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      aria-label={fullscreen.active ? `Exit full screen ${name}` : `Full screen ${name}`}
      className={cn(GLASS_BUTTON, 'absolute z-20', className)}
      onPress={fullscreen.active ? fullscreen.exit : fullscreen.enter}
    >
      <HugeiconsIcon icon={fullscreen.active ? Cancel01Icon : FullScreenIcon} size={14} />
    </Button>
  );
}
