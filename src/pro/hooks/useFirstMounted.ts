import { useEffect, useState } from 'react';

const owners = new Map<string, symbol>();
const waiting = new Map<string, Set<() => void>>();

/** True in the first mounted component per key; when it unmounts, the next one still mounted takes over. */
export function useFirstMounted(key: string): boolean {
  const [me] = useState(() => Symbol(key));
  const [first, setFirst] = useState(false);
  useEffect(() => {
    const queue = waiting.get(key) ?? new Set<() => void>();
    waiting.set(key, queue);
    const claim = () => {
      if (owners.has(key)) return;
      owners.set(key, me);
      setFirst(true);
    };
    claim();
    queue.add(claim);
    return () => {
      queue.delete(claim);
      if (owners.get(key) !== me) return;
      owners.delete(key);
      queue.forEach((next) => next());
    };
  }, [key, me]);
  return first;
}
