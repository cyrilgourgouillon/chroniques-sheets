/** Whether the player asked for fewer animations, here or in their system. */
export const prefersStillness = () => document.documentElement.dataset.reduceMotion === 'true'
  || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
