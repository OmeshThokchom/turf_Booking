import { useSyncExternalStore } from 'react';

const DESKTOP_QUERY = '(min-width: 1024px)';

let sharedMql: MediaQueryList | null = null;

function getMql(): MediaQueryList | null {
  if (typeof window === 'undefined') return null;
  if (!sharedMql) {
    sharedMql = window.matchMedia(DESKTOP_QUERY);
  }
  return sharedMql;
}

function subscribe(callback: () => void): () => void {
  const mql = getMql();
  if (!mql) return () => {};
  mql.addEventListener('change', callback);
  return () => mql.removeEventListener('change', callback);
}

function getSnapshot(): boolean {
  return getMql()?.matches ?? false;
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Single shared MediaQueryList store across the entire Admin App —
 * avoids registering/tearing down `matchMedia` listeners on every tab mount.
 */
export function useViewport() {
  const isDesktop = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { isDesktop, isMobile: !isDesktop };
}
