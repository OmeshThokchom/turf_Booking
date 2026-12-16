import { useCallback, useEffect, useState } from 'react';

export type AppRoute = '/' | '/book';

function normalizePath(pathname: string): AppRoute {
  return pathname.startsWith('/book') ? '/book' : '/';
}

export function useRoute() {
  const [route, setRoute] = useState<AppRoute>(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute, sectionHash?: string) => {
    const targetUrl = sectionHash ? `${nextRoute}#${sectionHash}` : nextRoute;
    if (window.location.pathname !== nextRoute || window.location.hash !== (sectionHash ? `#${sectionHash}` : '')) {
      window.history.pushState({}, '', targetUrl);
    }
    setRoute(nextRoute);

    if (sectionHash) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionHash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return { route, navigate };
}
