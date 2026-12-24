import type { GemName } from '@/features/dice/model/gems';
import amber from '@/features/dice/photos/amber.webp';
import amethyst from '@/features/dice/photos/amethyst.webp';
import emerald from '@/features/dice/photos/emerald.webp';
import lagoon from '@/features/dice/photos/lagoon.webp';
import own from '@/features/dice/photos/own.webp';
import ruby from '@/features/dice/photos/ruby.webp';
import sapphire from '@/features/dice/photos/sapphire.webp';

/** Every set with a d20 of each colour, and with its own: one row for each set, in their order. */
export const PHOTOS: Record<GemName | 'own', string> = {
  ruby, amber, emerald, lagoon, sapphire, amethyst, own,
};
