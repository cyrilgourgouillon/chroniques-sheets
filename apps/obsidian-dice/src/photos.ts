import type { GemName } from '@chroniques/dice-3d';
import amber from '@chroniques/dice-3d/photos/amber.webp';
import amethyst from '@chroniques/dice-3d/photos/amethyst.webp';
import emerald from '@chroniques/dice-3d/photos/emerald.webp';
import lagoon from '@chroniques/dice-3d/photos/lagoon.webp';
import own from '@chroniques/dice-3d/photos/own.webp';
import ruby from '@chroniques/dice-3d/photos/ruby.webp';
import sapphire from '@chroniques/dice-3d/photos/sapphire.webp';

/** Every set with a d20 of each colour, and with its own: one row for each set, in their order. */
export const PHOTOS: Record<GemName | 'own', string> = {
  ruby, amber, emerald, lagoon, sapphire, amethyst, own,
};
