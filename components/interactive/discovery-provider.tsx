'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  awardDiscovery,
  discoveryCount,
  primaryIds,
  readDiscoveries,
  stamps,
  writeDiscoveries,
  type Discoveries,
  type DiscoveryId,
} from '@/lib/discoveries';

const DiscoveryActions = createContext<(id: DiscoveryId) => void>(() => {});
const Collection = createContext<{
  count: number;
  hasDiscovered: (id: DiscoveryId) => boolean;
  reset: () => void;
}>({
  count: 0,
  hasDiscovered: () => false,
  reset: () => {},
});

export const useDiscover = () => useContext(DiscoveryActions);
export const useCollection = () => useContext(Collection);

// Accessing the storage property itself can throw in some browser contexts.
const browserStorage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) => window.localStorage.setItem(key, value),
};

export function DiscoveryProvider({ children }: { children: ReactNode }) {
  const saved = useRef<Discoveries | null>(null);
  const [discoveries, setDiscoveries] = useState<Discoveries>({});
  const [notice, setNotice] = useState<{ id: DiscoveryId; complete: boolean } | null>(null);

  const initialize = useCallback((element: HTMLSpanElement | null) => {
    if (element && saved.current === null) {
      saved.current = readDiscoveries(browserStorage);
      setDiscoveries(saved.current);
    }
  }, []);

  const discover = useCallback((id: DiscoveryId) => {
    const current = (saved.current ??= readDiscoveries(browserStorage));
    const next = awardDiscovery(current, id);
    if (next === current) return;
    saved.current = next;
    writeDiscoveries(browserStorage, next);
    setDiscoveries(next);
    setNotice({ id, complete: discoveryCount(next) === primaryIds.length });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const reset = () => {
    saved.current = {};
    writeDiscoveries(browserStorage, saved.current);
    setDiscoveries(saved.current);
    setNotice(null);
  };

  return (
    <DiscoveryActions.Provider value={discover}>
      <Collection.Provider
        value={{
          count: discoveryCount(discoveries),
          hasDiscovered: (id) => Boolean(discoveries[id]),
          reset,
        }}
      >
        {children}
        <span className={notice ? 'discovery-notice' : 'sr-only'} role="status" ref={initialize}>
          {notice
            ? `A stamp for your postcard. ${stamps[notice.id]}.${notice.complete ? ' Collection complete.' : ''}`
            : ''}
        </span>
      </Collection.Provider>
    </DiscoveryActions.Provider>
  );
}
