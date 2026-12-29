import { prefersStillness } from '@chroniques/common';

/** Glides, or jumps for those who reduced animations. */
export const scrollBehavior = (): ScrollBehavior => (prefersStillness() ? 'instant' : 'smooth');
