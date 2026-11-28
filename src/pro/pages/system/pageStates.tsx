/**
 * Page states shared by the pro System and Network pages (as Mobility's and Vacuums'): loading,
 * not set up (a link to Home Assistant's integrations), "HA unreachable" over the last page, and
 * the history window toggle.
 */
import type { ReactNode } from 'react';
import { Alert, AlertDialog, Button, Skeleton, ToggleButton, ToggleButtonGroup } from '@heroui/react';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { Alert02Icon, Cancel01Icon, Clock01Icon, Link04Icon, Refresh01Icon, ServerStack01Icon } from '@hugeicons/core-free-icons';
import { haWebSocketService } from '@/services/haWebSocket';

export function PageLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-4">
      <Skeleton className="h-11 w-72 rounded-full" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[88px] rounded-[20px]" />
        ))}
      </div>
      <Skeleton className="h-[260px] rounded-[26px]" />
    </div>
  );
}

export function NotSetUp({ haUrl, title, body, icon = ServerStack01Icon }: { haUrl?: string | null; title: string; body: string; icon?: IconSvgElement }) {
  return (
    <section aria-label={title} className="pro-surface flex flex-col items-center gap-4 rounded-[32px] px-6 py-14 text-center">
      <span className="pro-soft grid size-16 place-items-center rounded-[22px]">
        <HugeiconsIcon icon={icon} size={30} />
      </span>
      <div className="max-w-md">
        <h2 className="text-[26px] font-light tracking-tight">{title}</h2>
        <p className="mt-2 text-[15px] text-muted">{body}</p>
      </div>
      {haUrl ? (
        <Button variant="secondary" className="gap-1.5 rounded-full" onPress={() => window.open(`${haUrl.replace(/\/$/, '')}/config/integrations/dashboard`, '_blank', 'noopener,noreferrer')}>
          <HugeiconsIcon icon={Link04Icon} size={16} />
          Add an integration in Home Assistant
        </Button>
      ) : null}
    </section>
  );
}

export function Unreachable({ children }: { children?: ReactNode }) {
  const retry = () => {
    const url = haWebSocketService.getCurrentUrl();
    const token = haWebSocketService.getCurrentToken();
    if (url && token) haWebSocketService.connect(url, token, true);
  };
  return (
    <div className="flex flex-col gap-4">
      <Alert status="danger" className="items-center rounded-[22px]">
        <Alert.Indicator>
          <HugeiconsIcon icon={Alert02Icon} size={18} />
        </Alert.Indicator>
        <Alert.Content>
          <Alert.Title>Can’t reach Home Assistant</Alert.Title>
          <Alert.Description>Showing what was last reported. The controls are paused until it’s back.</Alert.Description>
        </Alert.Content>
        <Button size="sm" variant="danger" className="shrink-0 gap-1.5 rounded-full" onPress={retry}>
          <HugeiconsIcon icon={Refresh01Icon} size={15} />
          Retry
        </Button>
      </Alert>
      {children ? (
        <div aria-disabled="true" inert className="pointer-events-none opacity-55 grayscale-[35%]">
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** The history window toggle, shared by the System and Network pages. */
export function WindowToggle({ options, value, onChange }: { options: readonly { id: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return (
    <ToggleButtonGroup aria-label="History window" size="sm" selectionMode="single" disallowEmptySelection selectedKeys={new Set([value])} onSelectionChange={(k) => onChange(String([...k][0]))}>
      {options.map((w) => (
        <ToggleButton key={w.id} id={w.id} className="gap-1 px-3 text-[13px]">
          <HugeiconsIcon icon={Clock01Icon} size={13} />
          {w.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

export type Ask = { id: string; title: string; body: string; label: string; icon: IconSvgElement; danger?: boolean };

/** Asks before a power action (restart, shut down, wake), as the classic pages do. */
export function Confirm({ ask, onClose, onConfirm, page }: { ask: Ask | null; onClose: () => void; onConfirm: (a: Ask) => void; page: string }) {
  return (
    <AlertDialog.Backdrop isOpen={ask !== null} onOpenChange={(open) => !open && onClose()}>
      <AlertDialog.Container size="sm">
        <AlertDialog.Dialog className="pro" data-page={page}>
          <AlertDialog.Header>
            <AlertDialog.Icon status={ask?.danger ? 'danger' : 'warning'} />
            <AlertDialog.Heading>{ask?.title}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>
            <p className="text-sm">{ask?.body}</p>
          </AlertDialog.Body>
          <AlertDialog.Footer className="gap-2">
            <Button size="sm" variant="tertiary" className="gap-1.5" onPress={onClose}>
              <HugeiconsIcon icon={Cancel01Icon} size={15} />
              Cancel
            </Button>
            <Button
              size="sm"
              variant={ask?.danger ? 'danger' : 'primary'}
              className="gap-1.5"
              onPress={() => {
                if (ask) onConfirm(ask);
                onClose();
              }}
            >
              {ask ? <HugeiconsIcon icon={ask.icon} size={15} /> : null}
              {ask?.label}
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
