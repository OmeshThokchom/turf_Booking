import { useEffect, useRef } from 'react';
import { hapticTap } from '../lib/native';

const MAX_TOUCH_PULL = 76;
const MAX_WHEEL_PULL = 46;

function rubberBand(distance: number, maxPull: number, factor = 0.55): number {
  const abs = Math.abs(distance);
  if (abs <= 0) return 0;
  const damped = (factor * abs * maxPull) / (abs + factor * maxPull);
  return distance >= 0 ? damped : -damped;
}

function isAtTop(): boolean {
  return window.scrollY <= 0.5;
}

function isAtBottom(): boolean {
  const doc = document.documentElement;
  return window.scrollY + window.innerHeight >= doc.scrollHeight - 1.5;
}

function isInsideNestedScrollOrModal(target: EventTarget | null): boolean {
  let node = target instanceof HTMLElement ? target : null;
  while (node && node !== document.body) {
    if (node.getAttribute('role') === 'dialog') return true;
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      node.scrollHeight > node.clientHeight + 2
    ) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

export interface RubberBandState {
  offset: number;
}

/**
 * Silky 60/120fps iOS rubber-band overscroll powered by a real rAF damped spring
 * (zero CSS transition swapping, zero compositor layer teardown, zero flicker).
 * Also notifies an optional subscriber so the floating iOS scrollbar compresses
 * smoothly during overscroll just like a real iPhone.
 */
export function useIosRubberBand(onOverscroll?: (offsetPx: number) => void) {
  const ref = useRef<HTMLElement | null>(null);
  const onOverscrollRef = useRef(onOverscroll);
  onOverscrollRef.current = onOverscroll;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    // Permanently keep a single GPU layer so there is never a create/destroy flicker
    el.style.transform = 'translate3d(0, 0, 0)';
    el.style.backfaceVisibility = 'hidden';

    let currentY = 0;
    let targetY = 0;
    let velocityY = 0;
    let dragging = false;
    let pullDir: 'top' | 'bottom' | null = null;
    let startX = 0;
    let startY = 0;
    let hapticFired = false;
    let rafId = 0;
    let lastTime = 0;
    let wheelAccum = 0;
    let wheelReleaseTimer: number | null = null;

    const writeTransform = (y: number) => {
      el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      onOverscrollRef.current?.(y);
    };

    const startLoop = () => {
      if (rafId) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(step);
    };

    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      if (dragging) {
        // Ultra-responsive tracking while finger/wheel is actively pulling
        const lerp = 1 - Math.exp(-32 * dt);
        currentY += (targetY - currentY) * lerp;
        velocityY = 0;
        writeTransform(currentY);
        rafId = window.requestAnimationFrame(step);
        return;
      }

      // Critically-damped iOS spring release back to 0 (stiffness=220, damping=28)
      const stiffness = 220;
      const damping = 28;
      const force = -stiffness * currentY - damping * velocityY;
      velocityY += force * dt;
      currentY += velocityY * dt;

      if (Math.abs(currentY) < 0.15 && Math.abs(velocityY) < 0.5) {
        currentY = 0;
        velocityY = 0;
        writeTransform(0);
        rafId = 0;
        return;
      }

      writeTransform(currentY);
      rafId = window.requestAnimationFrame(step);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || isInsideNestedScrollOrModal(e.target)) {
        dragging = false;
        pullDir = null;
        return;
      }
      const t = e.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      dragging = false;
      pullDir = null;
      hapticFired = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;

      if (!dragging) {
        if (Math.abs(dx) > Math.abs(dy) * 0.85) return;
        if (dy > 4 && isAtTop()) {
          dragging = true;
          pullDir = 'top';
          startY = t.clientY;
        } else if (dy < -4 && isAtBottom()) {
          dragging = true;
          pullDir = 'bottom';
          startY = t.clientY;
        } else {
          return;
        }
      }

      const delta = t.clientY - startY;
      if (pullDir === 'top' && delta > 0) {
        if (e.cancelable) e.preventDefault();
        targetY = rubberBand(delta, MAX_TOUCH_PULL);
        if (!hapticFired && targetY >= 40) {
          hapticFired = true;
          hapticTap();
        }
        startLoop();
      } else if (pullDir === 'bottom' && delta < 0) {
        if (e.cancelable) e.preventDefault();
        targetY = rubberBand(delta, MAX_TOUCH_PULL);
        if (!hapticFired && Math.abs(targetY) >= 40) {
          hapticFired = true;
          hapticTap();
        }
        startLoop();
      } else {
        dragging = false;
        pullDir = null;
        targetY = 0;
        startLoop();
      }
    };

    const onTouchEnd = () => {
      if (!dragging && currentY === 0) return;
      dragging = false;
      pullDir = null;
      targetY = 0;
      startLoop();
    };

    const onWheel = (e: WheelEvent) => {
      if (isInsideNestedScrollOrModal(e.target)) return;
      const pushingTop = e.deltaY < 0 && isAtTop();
      const pushingBottom = e.deltaY > 0 && isAtBottom();

      if (!pushingTop && !pushingBottom) {
        if (wheelAccum !== 0) {
          wheelAccum = 0;
          dragging = false;
          targetY = 0;
          startLoop();
        }
        return;
      }

      if (e.cancelable) e.preventDefault();
      wheelAccum = Math.max(-260, Math.min(260, wheelAccum - e.deltaY * 0.55));
      dragging = true;
      targetY = rubberBand(wheelAccum, MAX_WHEEL_PULL, 0.52);
      startLoop();

      if (wheelReleaseTimer !== null) window.clearTimeout(wheelReleaseTimer);
      wheelReleaseTimer = window.setTimeout(() => {
        wheelAccum = 0;
        dragging = false;
        targetY = 0;
        startLoop();
      }, 95);
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (wheelReleaseTimer !== null) window.clearTimeout(wheelReleaseTimer);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('wheel', onWheel);
      el.style.transform = '';
      el.style.backfaceVisibility = '';
    };
  }, []);

  return ref;
}
