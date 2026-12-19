import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';

export interface IosScrollIndicatorHandle {
  setOverscroll: (offsetPx: number) => void;
}

/**
 * Floating iOS-style translucent slim pill scrollbar:
 * - Auto-fades in cleanly during scroll or rubber-band pull, fades out smoothly at rest.
 * - Compresses slightly at top/bottom overscroll just like UIScrollView on iPhone.
 * - 100% direct DOM GPU updates (zero React re-renders during scroll).
 */
export const IosScrollIndicator = forwardRef<IosScrollIndicatorHandle>(
  function IosScrollIndicator(_props, forwardedRef) {
    const thumbRef = useRef<HTMLDivElement | null>(null);
    const hideTimerRef = useRef<number | null>(null);
    const overscrollRef = useRef(0);

    const updateThumb = (show = true) => {
      const thumb = thumbRef.current;
      if (!thumb) return;

      const viewH = window.innerHeight;
      const docH = document.documentElement.scrollHeight;
      const maxScroll = docH - viewH;

      // Hide scrollbar cleanly on short pages that fit comfortably in viewport
      if (maxScroll <= 40) {
        thumb.style.opacity = '0';
        return;
      }

      const topInset = 10;
      const bottomInset = 92; // Stay neatly above the floating bottom pill nav
      const trackH = Math.max(80, viewH - topInset - bottomInset);
      const baseThumbH = Math.max(36, Math.min(trackH * 0.55, (viewH / docH) * trackH));

      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      const over = overscrollRef.current;

      // Only compress thumb when actively stretching the edge we're actually scrolled to
      const stretchingEdge =
        (over > 0 && progress <= 0.05) || (over < 0 && progress >= 0.95);
      const absOver = stretchingEdge ? Math.abs(over) : 0;
      const compressedH = Math.max(20, baseThumbH - absOver * 0.35);

      // Always interpolate strictly from real scroll progress — never teleport top <-> bottom
      const thumbY = topInset + progress * (trackH - compressedH);

      thumb.style.height = `${compressedH.toFixed(1)}px`;
      thumb.style.transform = `translate3d(0, ${thumbY.toFixed(1)}px, 0)`;

      if (show) {
        thumb.style.opacity = '1';
        if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = window.setTimeout(() => {
          if (thumbRef.current && Math.abs(overscrollRef.current) < 0.5) {
            thumbRef.current.style.opacity = '0';
          }
        }, 680);
      }
    };

    useImperativeHandle(forwardedRef, () => ({
      setOverscroll(offsetPx: number) {
        overscrollRef.current = offsetPx;
        updateThumb(Math.abs(offsetPx) > 0.5);
      },
    }));

    useEffect(() => {
      let rafId = 0;
      const onScroll = () => {
        if (rafId) return;
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          updateThumb(true);
        });
      };

      const onResize = () => updateThumb(false);

      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onResize, { passive: true });

      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onResize);
      };
    }, []);

    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 right-[3px] z-50 w-[3.5px]"
      >
        <div
          ref={thumbRef}
          className="w-full rounded-full bg-white/42 shadow-[0_0_6px_rgba(0,0,0,0.45)]"
          style={{
            height: '44px',
            opacity: 0,
            transform: 'translate3d(0, 10px, 0)',
            transition: 'opacity 320ms ease',
            willChange: 'transform, opacity, height',
          }}
        />
      </div>
    );
  }
);
