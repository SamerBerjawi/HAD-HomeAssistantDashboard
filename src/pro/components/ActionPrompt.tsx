/**
 * The dialog for `actionGuard`: a lock's PIN or a garage confirmation. Mount it anywhere; when several
 * are mounted (one per AHC card), the first one draws; when it goes, the next one does.
 */
import { useEffect, useState } from 'react';
import { Button, InputGroup, Label, Modal, TextField } from '@heroui/react';
import { cn } from '@/lib/utils';
import { usePrompt } from '../lib/actionGuard';
import { useFirstMounted } from '../hooks/useFirstMounted';

export function ActionPrompt({ className }: { className?: string }) {
  const isOwner = useFirstMounted('action-prompt');
  useEffect(() => {
    usePrompt.setState((s) => ({ mounted: s.mounted + 1 }));
    return () => usePrompt.setState((s) => ({ mounted: s.mounted - 1 }));
  }, []);
  const { request, answer } = usePrompt();
  const [code, setCode] = useState('');
  useEffect(() => setCode(''), [request]);
  if (!isOwner) return null;
  const close = () => answer(null);
  return (
    <Modal.Backdrop isOpen={!!request} onOpenChange={(open) => !open && close()}>
      <Modal.Container size="sm">
        <Modal.Dialog aria-label={request?.title ?? 'Confirm'} className={cn('pro', className)}>
          <Modal.Header>
            <Modal.Heading>{request?.title}</Modal.Heading>
          </Modal.Header>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              answer(request?.kind === 'code' ? code : true);
            }}
          >
            <Modal.Body>
              {request?.kind === 'code' ? (
                <TextField name="code" value={code} onChange={setCode} autoFocus>
                  <Label>Code</Label>
                  <InputGroup fullWidth variant="secondary">
                    <InputGroup.Input type="password" inputMode={request.numeric ? 'numeric' : 'text'} autoComplete="off" />
                  </InputGroup>
                </TextField>
              ) : (
                <p className="text-sm text-muted">{request?.body}</p>
              )}
            </Modal.Body>
            <Modal.Footer>
              <Button size="sm" variant="ghost" onPress={close}>
                Cancel
              </Button>
              <Button size="sm" variant="primary" type="submit" isDisabled={request?.kind === 'code' && !code}>
                {request?.kind === 'confirm' ? request.confirm : 'OK'}
              </Button>
            </Modal.Footer>
          </form>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
