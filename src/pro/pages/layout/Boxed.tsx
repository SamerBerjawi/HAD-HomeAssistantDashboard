import type { ReactNode } from 'react';
import { useBoxSize } from '../../widgets/shared/useBoxSize';

/** A page card in a fixed grid cell: measures its width for the card and scrolls what doesn't fit. */
export function Boxed({ children }: { children: (width: number) => ReactNode }) {
  const box = useBoxSize<HTMLDivElement>({ width: 320, height: 0 });
  return (
    <div ref={box.ref} className="h-full min-h-0 overflow-y-auto overflow-x-hidden [scrollbar-width:thin]">
      {children(box.width)}
    </div>
  );
}
