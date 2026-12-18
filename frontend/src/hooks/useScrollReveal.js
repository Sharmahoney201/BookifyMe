import { useEffect } from 'react';

/**
 * Scroll-reveal: adds `is-visible` to every [data-reveal] element inside `rootRef`
 * once it enters the viewport. Elements are revealed immediately when the user
 * prefers reduced motion or IntersectionObserver is unavailable.
 */
export function useScrollReveal(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const items = root.querySelectorAll('[data-reveal]');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 },
    );

    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [rootRef]);
}
