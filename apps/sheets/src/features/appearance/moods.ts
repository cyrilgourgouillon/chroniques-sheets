import { range } from '@/shared/utils/range';
import { AT_REST, type Pose } from '@chroniques/portrait';
import { PACE_MS } from '@chroniques/common/pixels';

/** A pose, and for how many milliseconds it is held. */
export type Beat = readonly [pose: Pose, duration: number];
type Scene = readonly Beat[];

export const BLINKING: Pose = { eyes: 'shut', lift: 0 };

const happy = (lift: number, duration: number): Beat => [{ eyes: 'happy', lift }, duration];
const HOP: Scene = [3, 5, 5, 3, 0, 2, 0].map((lift) => happy(lift, 70));
/** The result of a throw stays over the page about as long. */
const DICE_SHOWN_MS = 3900;

/** Once when the die lands, and once more when its scene has cleared. */
const JOY: Scene = [...HOP, happy(0, DICE_SHOWN_MS), ...HOP, happy(0, 1600)];

const SWEAT: Scene = range(9).map((at) => [{ ...AT_REST, happening: { kind: 'ashamed', at } }, 90]);
const EMBARRASSED: Pose = { ...AT_REST, happening: { kind: 'ashamed', at: 9 } };
const SHAME: Scene = [[{ ...AT_REST, eyes: 'wincing' }, 420], ...SWEAT, [EMBARRASSED, DICE_SHOWN_MS - 1200], ...SWEAT, [EMBARRASSED, 1400]];

/** Less than half a second: a fight is full of them. */
const BLOW: Scene = [
  [{
    ...AT_REST, eyes: 'wincing', shift: -1, isStruck: true,
  }, 70],
  ...[-3, -2, -1, 0].map((shift): Beat => [{ ...AT_REST, eyes: 'wincing', shift }, 95]),
];
const HEALING: Scene = range(11).map((at) => [{ ...AT_REST, eyes: 'happy', happening: { kind: 'mending', at } }, 60]);

/** The night goes by, then the character wakes up in a good mood. */
const NIGHT: Scene = [...range(48).map((nap): Beat => [{ ...BLINKING, nap }, PACE_MS]), happy(0, 500), ...HOP, happy(0, 1200)];

/** Struck down, the character loses their colours, then candles are lit one by one. */
const FALL: Scene = [
  ...BLOW.map(([pose, duration]): Beat => [{ ...pose, happening: { kind: 'falling', at: 0 } }, duration]),
  ...range(16).map((step): Beat => [{ ...BLINKING, happening: { kind: 'falling', at: (step + 1) / 16 } }, 100]),
  ...range(4).map((lit): Beat => [{ ...BLINKING, candles: { tick: lit, lit } }, 340]),
];
const waking = (steps: readonly number[]): Scene => steps.map((step) => [{ ...BLINKING, happening: { kind: 'waking', at: step / 14 } }, 100]);
const WAKING: Scene = [...waking(range(15)), happy(0, 300), ...HOP, happy(0, 900)];
/** A natural 20 brings the character back: its own scene is over the page first. */
const REVIVED: Scene = [[{ ...BLINKING, happening: { kind: 'waking', at: 0 } }, DICE_SHOWN_MS], ...WAKING];

export const MOODS = {
  joy: JOY, shame: SHAME, blow: BLOW, healing: HEALING, night: NIGHT, fall: FALL, waking: WAKING, revived: REVIVED,
} as const;
export type Mood = keyof typeof MOODS;

/** For who asked for fewer animations: one picture, or nothing where the sheet already says it all. */
export const STILL_MOODS: Partial<Record<Mood, Scene>> = {
  joy: [happy(0, 6000)], shame: [[EMBARRASSED, 6000]], night: [[{ ...BLINKING, nap: 5 }, 5000]],
};
