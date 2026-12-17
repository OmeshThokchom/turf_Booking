import { useCallback, useEffect, useState } from 'react';

export type AppRoute = '/' | '/book' | '/about' | '/training';

const ROUTE_TITLES: Record<AppRoute, string> = {
  '/': 'Ima Lairembi Sport Arena (ILSA) — Football Turf Booking · Mayang Imphal',
  '/book': 'Book a Slot — Ima Lairembi Sport Arena (ILSA)',
  '/about': 'About & Location — Ima Lairembi Sport Arena (ILSA)',
  '/training': 'Training & Academy — Ima Lairembi Sport Arena (ILSA)',
};

function normalizePath(pathname: string): AppRoute {
  const clean = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (clean === '/book' || clean.startsWith('/book/')) return '/book';
  if (clean === '/about' || clean.startsWith('/about/')) return '/about';
  if (clean === '/training' || clean.startsWith('/training/')) return '/training';
  return '/';
}

export function useRoute() {
  const [route, setRoute] = useState<AppRoute>(() => normalizePath(window.location.pathname));

  useEffect(() => {
    document.title = ROUTE_TITLES[route];
  }, [route]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, sectionHash?: string) => {
    const targetUrl = sectionHash ? `${nextRoute}#${sectionHash}` : nextRoute;
    if (
      window.location.pathname !== nextRoute ||
      window.location.hash !== (sectionHash ? `#${sectionHash}` : '')
    ) {
      window.history.pushState({}, '', targetUrl);
    }
    setRoute(nextRoute);

    if (sectionHash) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionHash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  return { route, navigate };
}
