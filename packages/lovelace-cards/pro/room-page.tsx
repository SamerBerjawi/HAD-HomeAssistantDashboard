import { lazy, Suspense, useMemo } from 'react';
import { Modal } from '@heroui/react';
import { buildRoomsPage } from '../../../src/pro/lib/roomsPage';
import { navigatedInDashboard, openTab, useRuntime } from './runtime';

const RoomPage = lazy(() => import('../../../src/pro/pages/room/RoomPage'));

function useRooms() {
  const {store,config} = useRuntime();
  return useMemo(
    () => buildRoomsPage(store.resolvedAreas, store.floors, config.rooms?.favoriteAreas, [], {overrides:config.rooms?.areaOverrides}).rooms,
    [store.resolvedAreas, store.floors, config.rooms?.favoriteAreas, config.rooms?.areaOverrides],
  );
}

/** A room page inline, for a dashboard subview (the strategy puts one per area). */
export function RoomPageView({area}: {area:string}) {
  const {open} = useRuntime();
  const rooms = useRooms();
  return (
    <div className="min-h-0 overflow-y-auto p-3 sm:p-5" data-page="rooms">
      <Suspense fallback={null}>
        {/* Opened from a pasted link, going back would leave HA: go to the Rooms view instead. */}
        <RoomPage key={area} areaId={area} rooms={rooms} onBack={() => (navigatedInDashboard ? history.back() : openTab('rooms'))} onOpenRoom={id => open('room', id)}/>
      </Suspense>
    </div>
  );
}

export function RoomPageDialog({area, onClose}: {area:string; onClose:()=>void}) {
  const {open} = useRuntime();
  const rooms = useRooms();
  return (
    <Modal.Backdrop isOpen onOpenChange={isOpen => {if (!isOpen) onClose();}}>
      <Modal.Container size="full">
        <Modal.Dialog aria-label={rooms.find(room => room.areaId === area)?.name ?? 'Room'} className="pro" data-page="rooms">
          <Modal.CloseTrigger/>
          <Modal.Body className="min-h-0 overflow-y-auto p-3 sm:p-5">
            <Suspense fallback={null}>
              <RoomPage key={area} areaId={area} rooms={rooms} onBack={onClose} onOpenRoom={id => open('room', id)}/>
            </Suspense>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
