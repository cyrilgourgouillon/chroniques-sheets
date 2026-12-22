const prefersStillness = () => document.documentElement.dataset.reduceMotion === 'true'
  || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Glides, or jumps for those who reduced animations. */
export const scrollBehavior = (): ScrollBehavior => (prefersStillness() ? 'instant' : 'smooth');
