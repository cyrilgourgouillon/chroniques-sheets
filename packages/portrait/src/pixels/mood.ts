import { isDark } from '@chroniques/common/pixels';
import type { Eyes, FaceShape } from './face';
import { INK, LIGHT, type Layer } from './layers';

export type Mood = 'smile' | 'neutral' | 'sulk';
const MOODS: readonly string[] = ['smile', 'neutral', 'sulk'];
export const isMood = (value: unknown): value is Mood => typeof value === 'string' && MOODS.includes(value);

const CHEEKS: Layer = ['#e0564f', 'M16 19h3v1h-3ZM29 19h3v1h-3Z', 0.3];
const GRIN = 'M20 20h1v1h6v-1h1v1h-1v1h-1v1h-4v-1h-1v-1h-1Z';
const TEETH: Layer = ['#fff6e6', 'M22 21h4v1h-4Z'];
const POUT = 'M22 21h4v1h1v1h-1v-1h-4v1h-1v-1h1Z';
const FLAT = 'M22 21h4v1h-4Z';
/** The brows of who sulks come down on the eyes. */
const SCOWL = 'M17 14h2v1h2v1h-3v-1h-1ZM31 14h-2v1h-2v1h3v-1h1Z';
const ORC_SCOWL = 'M16 13h2v1h2v1h1v1h-3v-1h-1v-1h-1ZM32 13h-2v1h-2v1h-1v1h3v-1h1v-1h1Z';

/** Everyone but the dragons: their brows, and a mouth that shows through a beard. */
export function moodLayers(mood: Mood, {
  shape, shade, hair, eyes, bearded,
}: { shape: FaceShape; shade: string; hair: string; eyes: Eyes; bearded: boolean }): { brows: Layer[]; mouth: Layer[] } {
  const orcish = shape === 'orc';
  // On a dark beard, a dark line would not be seen.
  const line = bearded && isDark(hair) ? '#c98474' : INK;
  const lips: Layer = bearded ? [line, mood === 'sulk' ? POUT : FLAT] : [shade, mood === 'sulk' ? POUT : FLAT];
  return {
    // Darker than the hair, or the fringe would swallow them.
    brows: mood === 'sulk'
      ? [[hair, orcish ? ORC_SCOWL : SCOWL], [INK, orcish ? ORC_SCOWL : SCOWL, 0.6]]
      : [[hair, 'M18 14h3v1h-3ZM27 14h3v1h-3Z']],
    mouth: mood === 'smile' ? [CHEEKS, [bearded ? line : INK, GRIN, 0.92], TEETH] : [lips, ...(bearded ? [] : [[INK, mood === 'sulk' ? POUT : FLAT, 0.45]] as Layer[])],
  };
}

/** A muzzle says it with its corners and the bones over the eyes. */
export function dragonMood(mood: Mood, { skin, shade, eyes }: { skin: string; shade: string; eyes: Eyes }): Layer[] {
  const straight: Layer[] = [[skin, 'M18 22h1v1h-1ZM29 22h1v1h-1Z']];
  if (mood === 'neutral') return straight;
  if (mood === 'smile') return [[shade, 'M17 21h1v1h1v1h-1v-1h-1ZM31 21h-1v1h-1v1h1v-1h1Z'], ['#e0564f', 'M16 19h2v1h-2ZM30 19h2v1h-2Z', 0.35]];
  return [
    ...straight, [shade, 'M17 24h2v1h-1v1h-1ZM31 24h-2v1h1v1h1Z'],
    ...(eyes === 'open' ? [[INK, 'M16 14h3v1h2v2h-2v-1h-2v-1h-1ZM32 14h-3v1h-2v2h2v-1h2v-1h1Z']] as Layer[] : []),
  ];
}
