import { useEffect } from 'react';
import Lenis from 'lenis';

export function useSiteMotion() {
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;
    const hero = document.querySelector<HTMLElement>('.hero-copy');
    const images = [...document.querySelectorAll<HTMLElement>('.project-visual > img')];
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        reveal.unobserve(entry.target);
      }
    }, { threshold: 0.1 });
    document.querySelectorAll('.reveal').forEach(el => reveal.observe(el));

    const lenis = reduced ? null : new Lenis({
      duration: 1.45,
      easing: t => 1 - Math.pow(1 - t, 4),
      smoothWheel: true,
      syncTouch: true,
      syncTouchLerp: 0.075,
      touchInertiaExponent: 1.5,
      touchMultiplier: 1.1,
      anchors: { duration: 1.6 },
    });
    let frame = 0;
    let dirty = true;
    const markDirty = () => { dirty = true; };
    function update() {
      const height = innerHeight;
      const progress = scrollY / Math.max(1, root.scrollHeight - height);
      root.style.setProperty('--scroll-progress', String(progress));
      if (reduced) return;
      const exit = Math.min(1, scrollY / (height * 0.75));
      hero?.style.setProperty('--hero-drift', `${exit * -38}px`);
      hero?.style.setProperty('--hero-opacity', String(1 - exit * 0.85));
      for (const image of images) {
        const bounds = image.parentElement?.getBoundingClientRect();
        if (!bounds || bounds.bottom < 0 || bounds.top > height) continue;
        const position = (height / 2 - bounds.top - bounds.height / 2) / height;
        image.style.setProperty('--image-drift', `${Math.max(-1, Math.min(1, position)) * 24}px`);
      }
    }
    function tick(time: number) {
      lenis?.raf(time);
      if (dirty) { update(); dirty = false; }
      frame = requestAnimationFrame(tick);
    }
    function pointerMove(event: PointerEvent) {
      if (reduced || event.pointerType !== 'mouse') return;
      const target = event.target instanceof Element
        ? event.target.closest<HTMLElement>('.btn-glass, .btn-light, .service-card') : null;
      if (!target) return;
      const bounds = target.getBoundingClientRect();
      target.style.setProperty('--pointer-x', `${event.clientX - bounds.left}px`);
      target.style.setProperty('--pointer-y', `${event.clientY - bounds.top}px`);
    }
    addEventListener('scroll', markDirty, { passive: true });
    addEventListener('resize', markDirty, { passive: true });
    document.addEventListener('pointermove', pointerMove, { passive: true });
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      lenis?.destroy();
      reveal.disconnect();
      removeEventListener('scroll', markDirty);
      removeEventListener('resize', markDirty);
      document.removeEventListener('pointermove', pointerMove);
      root.style.removeProperty('--scroll-progress');
      hero?.style.removeProperty('--hero-drift');
      hero?.style.removeProperty('--hero-opacity');
      images.forEach(image => image.style.removeProperty('--image-drift'));
    };
  }, []);
}