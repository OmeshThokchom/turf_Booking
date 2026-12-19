import { useEffect, useState } from 'react';
import type { AppRoute } from './useRoute';

export type HeaderTone = 'paper' | 'dark';

interface HeaderToneState {
  tone: HeaderTone;
  scrolled: boolean;
  overHero: boolean;
}

/**
 * Dynamically adapts the header surface to whatever section sits behind it.
 * Watches `#top[data-header-tone]` via scroll, resize, and attribute mutations
 * so toggling hero stage modes (Anime vs Watercolor) or scrolling onto the
 * warm cotton-paper journal sections transitions the header immediately.
 */
export function useHeaderTone(route: AppRoute, probeY = 28): HeaderToneState {
  const [state, setState] = useState<HeaderToneState>(() => ({
    tone: route === '/' ? 'dark' : 'paper',
    scrolled: false,
    overHero: route === '/',
  }));

  useEffect(() => {
    const evaluate = () => {
      const scrolled = window.scrollY > 12;
      if (route !== '/') {
        setState((prev) =>
          prev.tone === 'paper' && prev.scrolled === scrolled && !prev.overHero
            ? prev
            : { tone: 'paper', scrolled, overHero: false }
        );
        return;
      }

      const hero = document.querySelector<HTMLElement>('[data-header-tone]');
      if (!hero) {
        setState((prev) =>
          prev.tone === 'paper' && prev.scrolled === scrolled && !prev.overHero
            ? prev
            : { tone: 'paper', scrolled, overHero: false }
        );
        return;
      }

      const rect = hero.getBoundingClientRect();
      const overHero = rect.bottom > probeY;
      const heroTone: HeaderTone = hero.dataset.headerTone === 'dark' ? 'dark' : 'paper';
      const tone: HeaderTone = overHero ? heroTone : 'paper';

      setState((prev) =>
        prev.tone === tone && prev.scrolled === scrolled && prev.overHero === overHero
          ? prev
          : { tone, scrolled, overHero }
      );
    };

    evaluate();
    const rafId = window.requestAnimationFrame(evaluate);

    const onScrollOrResize = () => evaluate();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    const observer = new MutationObserver(evaluate);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-header-tone'],
      childList: true,
      subtree: true,
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      observer.disconnect();
    };
  }, [route, probeY]);

  return state;
}
