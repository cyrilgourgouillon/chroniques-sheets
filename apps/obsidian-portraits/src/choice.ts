import { RINGS, type Ring } from '@chroniques/portrait';

export const IMAGES = ['both', 'portrait', 'token'] as const;
export type Images = (typeof IMAGES)[number];

/** What is remembered from one drawing to the next. */
export interface Choice {
  /** Where the images go. Empty for the folder of the attachments. */
  folder: string;
  images: Images;
  ring: Ring;
  /** Whether the note names them in its properties too. */
  hasProperties: boolean;
}

/** Whatever was stored, by this version or by an earlier one. */
export function readChoice(stored: unknown): Choice {
  const {
    folder, images, ring, hasProperties,
  } = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  return {
    folder: typeof folder === 'string' ? folder.trim() : '',
    images: IMAGES.find((known) => known === images) ?? 'both',
    ring: RINGS.find((known) => known === ring) ?? 'metal',
    hasProperties: hasProperties === true,
  };
}
