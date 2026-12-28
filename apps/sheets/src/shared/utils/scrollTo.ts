import { prefersStillness } from '@chroniques/dice-3d/graphics';

/** Glides, or jumps for those who reduced animations. */
export const scrollBehavior = (): ScrollBehavior => (prefersStillness() ? 'instant' : 'smooth');
