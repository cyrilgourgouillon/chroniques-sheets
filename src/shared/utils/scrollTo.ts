import { prefersStillness } from './stillness';

/** Glides, or jumps for those who reduced animations. */
export const scrollBehavior = (): ScrollBehavior => (prefersStillness() ? 'instant' : 'smooth');
