// src/hooks/useMediaQuery.ts
import { useEffect, useState } from 'react';

// брейкпоинты совпадают с media queries в CSS
export const MOBILE_BREAKPOINT = 640;
export const TABLET_BREAKPOINT = 1024;

export const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT}px)`;
export const TABLET_QUERY = `(max-width: ${TABLET_BREAKPOINT}px)`;

export const useMediaQuery = (query: string): boolean => {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia(query);
    const handle = () => setMatches(mql.matches);
    handle();
    // Safari < 14 знает только addListener
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handle);
      return () => mql.removeEventListener('change', handle);
    }
    mql.addListener(handle);
    return () => mql.removeListener(handle);
  }, [query]);

  return matches;
};

export const useIsMobile = () => useMediaQuery(MOBILE_QUERY);
export const useIsTablet = () => useMediaQuery(TABLET_QUERY);