import { useEffect, useState } from 'react';

// =========================================================
// RESPONSIVE BREAKPOINTS
// =========================================================

export const MOBILE_BREAKPOINT = 900;
export const TABLET_BREAKPOINT = 1024;

// =========================================================
// MEDIA QUERIES
// =========================================================

export const MOBILE_QUERY =
  `(max-width: ${MOBILE_BREAKPOINT}px)`;

export const TABLET_QUERY =
  `(min-width: ${MOBILE_BREAKPOINT + 1}px) and (max-width: ${TABLET_BREAKPOINT}px)`;

// =========================================================
// MEDIA QUERY HOOK
// =========================================================

export const useMediaQuery = (
  query: string,
): boolean => {
  const [matches, setMatches] = useState<boolean>(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return false;
    }

    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      setMatches(false);
      return;
    }

    const mediaQuery = window.matchMedia(query);

    const handleChange = () => {
      setMatches(mediaQuery.matches);
    };

    handleChange();

    // Современные браузеры.

    if (
      typeof mediaQuery.addEventListener === 'function'
    ) {
      mediaQuery.addEventListener(
        'change',
        handleChange,
      );

      return () => {
        mediaQuery.removeEventListener(
          'change',
          handleChange,
        );
      };
    }

    // Старые версии Safari.

    mediaQuery.addListener(handleChange);

    return () => {
      mediaQuery.removeListener(handleChange);
    };
  }, [query]);

  return matches;
};

// =========================================================
// DEVICE HELPERS
// =========================================================

export const useIsMobile = (): boolean => {
  return useMediaQuery(MOBILE_QUERY);
};

export const useIsTablet = (): boolean => {
  return useMediaQuery(TABLET_QUERY);
};