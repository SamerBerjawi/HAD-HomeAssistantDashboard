/**
 * The hub's two buttons for pages, kept apart from the hub so a page doesn't pull in every panel.
 */
import { Button } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { PaintBoardIcon } from '@hugeicons/core-free-icons';
import { useHub, type HubView } from './hubStore';

/** The one door: "Customize" with the paint-board icon, opening the hub on this page's options. */
export function CustomizeButton({ className, label = 'Customize', view = 'here' }: { className?: string; label?: string; view?: HubView }) {
  const openHub = useHub((s) => s.openHub);
  return (
    <Button size="sm" variant="tertiary" onPress={() => openHub(view)} className={className}>
      <HugeiconsIcon icon={PaintBoardIcon} size={16} />
      {label}
    </Button>
  );
}

/** Shared "Arrange on page" for a page's hub section: closes the hub and starts the page's edit mode. */
export function ArrangeButton({ onArrange, label = 'Arrange on page' }: { onArrange: () => void; label?: string }) {
  const close = useHub((s) => s.close);
  return (
    <Button
      variant="primary"
      onPress={() => {
        close();
        onArrange();
      }}
      className="gap-1.5 self-start rounded-full"
    >
      <HugeiconsIcon icon={PaintBoardIcon} size={16} />
      {label}
    </Button>
  );
}
