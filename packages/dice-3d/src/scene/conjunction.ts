import {
  Mesh, Object3D, Quaternion, Vector3,
} from 'three';
import {
  clamp01, createEffectKit, envelope, TAU, type CriticalEffect,
} from './criticalEffect';
import { createBlackout } from './blackout';
import type { DiceStage } from './diceStage';
import type { DieFigure } from './dieFigure';
import { addMeeting } from './meetingSky';
import { silhouetteOf } from './silhouette';
import { skinOf } from './triumphs/pieces';
import { shockOf } from './triumphs/crown';
import { paintSpot } from './triumphs/props';
import { addStars, ease, lowered } from './triumphs/sky';
import { createTheatre } from './triumphs/theatre';

/**
 * They come side by side to the middle, for both numbers to be read, and turn into the sun and the moon. Then one hides
 * the other, the sky opens, and each goes back to where it had fallen. `Flash.css` keeps the same time.
 */
const [GATHERS, CHANGE, BITES, TOTAL, PARTS, BACK] = [0.75, 1.5, 2.05, 3.25, 4.95, 5.95];
const LASTS = 6.15;
/** How large the two dice are side by side, then how large they get. The moon is a little wider than the sun: it has to hide it. */
const TOGETHER = 1.5;
const SIZES = { sun: 1.9, moon: 2.04 };
const HEIGHTS = { sun: 1.6, moon: 5 };
/** From the middle of the one to that of the other, in die radii: side by side, then as the moon sets off. */
const [CLOSE, APART] = [3.5, 4.4];
/** The light behind them. */
const SKY_SIZE = 4.15;
/** The dice are above the table, and what surrounds them is on it: it has to be a little larger to be seen around them. */
const SEEN = 1.03;
/** Over the two dice. */
const ABOVE = 4;

interface Traveller {
  figure: DieFigure;
  /** Where it had fallen. */
  home: Vector3;
  pose: Quaternion;
  /** How it lies once it is there, for its number to be read. */
  facing: Quaternion;
}

export type Pair = readonly [sun: DieFigure, moon: DieFigure];

/**
 * What the graphics card would only find out once the dice have landed, when there is no time left for it. All of it is
 * drawn once before the throw, out of sight, with the `forms` that will take the place of the dice. `moon` is the one
 * that will hide the other. The dice are not to leave before `ready`, and what was made for it is kept until they are done.
 */
export function rehearseConjunction(stage: DiceStage, moon: DieFigure, forms: readonly DieFigure[] = []) {
  const kit = createEffectKit(stage.scene);
  const skin = skinOf(moon.object);
  if (skin) {
    const own = skin.material;
    const blackout = createBlackout(moon);
    kit.addObject(new Mesh(skin.geometry, skin.material), 0, [blackout]);
    skin.material = own;
  }
  const theatre = createTheatre(kit, new Object3D());
  addStars(theatre, 1, () => 1);
  addMeeting(theatre, {
    outline: () => 1,
    size: 1,
    side: 1,
    at: () => ({
      sun: [0, 0], day: 0, crown: 0, shade: 0, shadow: [0, 0], shock: [0, 0],
    }),
    sparks: [{ isBehind: true, glare: () => 0 }],
  });
  const show = (isShown: boolean) => {
    kit.show(isShown);
    forms.forEach((form) => form.show(isShown));
  };
  show(false);
  let isOver = false;
  return {
    async ready() {
      await stage.compile();
      if (isOver) return;
      show(true);
      stage.rehearse();
      show(false);
      await stage.isReady();
    },
    destroy() {
      isOver = true;
      kit.destroy();
    },
  };
}

/**
 * The die of the sun and the one of the moon, wherever they fell. Those that are not what they have to be turn into it:
 * `forms` are then the dice that take their place, and that stay: nothing puts out a sun that has been hidden once.
 */
export function createConjunction(stage: DiceStage, figures: Pair, { forms, high = 0, shown }: {
  forms?: Pair;
  /** Above the middle of the view, to leave room for what is said under it. */
  high?: number;
  /** What both of them turn to, when they were not thrown: they keep what they fell on otherwise. */
  shown?: number;
} = {}): CriticalEffect {
  const kit = createEffectKit(stage.scene);
  const upright = new Vector3(0, 0, 1);
  const travellers = figures.map((figure): Traveller => {
    const { object: { position, quaternion } } = figure;
    return {
      figure,
      home: position.clone(),
      pose: quaternion.clone(),
      facing: shown === undefined ? quaternion.clone().premultiply(new Quaternion().setFromAxisAngle(upright, figure.askew())) : figure.poseFor(shown),
    };
  });
  const [sun, moon] = travellers;
  // On the same line, each on the side that it comes from.
  const side = moon.home.x < sun.home.x ? -1 : 1;
  const meeting = new Object3D();
  meeting.position.y = high;
  const theatre = createTheatre(kit, meeting, { reflections: stage.scene.environment });
  /** How far they have gone, from two dice to the sun and the moon. */
  const grownAt = (seconds: number) => ease((seconds - CHANGE) / (BITES - CHANGE));
  /** How far the moon is from the sun, along its way from the one side of it to the other. */
  const gapAt = (seconds: number) => {
    if (seconds < BITES) return CLOSE + (APART - CLOSE) * grownAt(seconds);
    if (seconds < TOTAL) return APART * (1 - ease((seconds - BITES) / (TOTAL - BITES)));
    return -0.9 * APART * ease((seconds - PARTS + 0.04) / 0.8);
  };
  /** Each goes half of the way. */
  const sunAt = (seconds: number) => (seconds < TOTAL ? (-side * gapAt(seconds)) / 2 : 0);
  // The die of the moon hides the sun, and it is no disc: the light leaves from its sides. It lies there with its number
  // upright, and it is seen from above the sun.
  const outline = silhouetteOf((forms?.[1] ?? moon.figure).object, moon.facing, SIZES.moon * SEEN);
  // Against the sun, there is nothing to see of it but its outline and its number.
  const blackout = createBlackout(forms?.[1] ?? moon.figure);
  const darkAt = (seconds: number) => ease((seconds - BITES) / (TOTAL - BITES)) * (1 - ease((seconds - PARTS + 0.1) / 0.7));
  addStars(theatre, 150, (seconds) => envelope(seconds, [TOTAL + 0.04, TOTAL + 0.4, PARTS - 0.05, PARTS + 0.3]));
  addMeeting(theatre, {
    outline,
    size: SKY_SIZE / 2,
    side,
    at: (seconds) => {
      const [comes, goes] = [clamp01((seconds - TOTAL + 0.3) / 0.45), clamp01((seconds - PARTS + 0.1) / 0.5)];
      return {
        sun: [sun.figure.object.position.x, sun.figure.object.position.y - high],
        day: envelope(seconds, [CHANGE, BITES, BITES + 0.3, TOTAL]) + 0.75 * envelope(seconds, [PARTS - 0.05, PARTS + 0.25, PARTS + 0.4, BACK]),
        crown: envelope(seconds, [TOTAL - 0.05, TOTAL + 0.5, PARTS - 0.16, PARTS]),
        shade: envelope(seconds, [0, GATHERS, PARTS + 0.3, BACK]) * (0.3 + 0.36 * ease((seconds - BITES) / (TOTAL - BITES)) * (1 - ease((seconds - PARTS) / 0.4))),
        shadow: [22 - 44 * comes, comes ? 26 - 52 * goes : 99],
        shock: shockOf(seconds, { at: TOTAL, reach: 20, lasts: 1.25 }),
      };
    },
    sparks: [
      { isBehind: true, glare: (seconds) => 1.05 * envelope(seconds, [TOTAL - 0.42, TOTAL - 0.02, TOTAL + 0.02, TOTAL + 0.34]) },
      { isBehind: false, glare: (seconds) => 1.3 * envelope(seconds, [PARTS - 0.16, PARTS + 0.02, PARTS + 0.08, PARTS + 0.36]) },
    ],
  });
  theatre.strike({ at: TOTAL, shake: 0.14 });
  // Each of them in a flash, softened, as it turns into what it was all along.
  if (forms) {
    const light = paintSpot('255 240 214', 0.3);
    [-1, 1].forEach((one) => theatre.sheet({
      map: light, additive: true, isWide: true, order: 8, z: ABOVE,
    }, (seconds, span) => {
      const share = lowered(ABOVE, span) / lowered(HEIGHTS.sun, span);
      return {
        x: ((one * gapAt(seconds)) / 2) * share, y: high * share, width: 5.6, opacity: 0.85 * envelope(seconds, [CHANGE - 0.2, CHANGE, CHANGE + 0.08, CHANGE + 0.5]),
      };
    }));
  }

  let hasChanged = false;
  const [place, turn, spin] = [new Vector3(), new Quaternion(), new Quaternion()];
  /** `nearer` is how much closer it looks than it would at the height of the sun: seen from above, that is larger, and further from the middle. */
  const send = ({
    figure, home, pose, facing,
  }: Traveller, seconds: number, {
    away, up, size, nearer = 1,
  }: { away: number; up: number; size: number; nearer?: number }, whirl: number, light = 1) => {
    const come = ease(seconds / GATHERS);
    const there = come * (1 - ease((seconds - PARTS - 0.3) / (BACK - PARTS - 0.3)));
    // They tremble before they give in, then change in one turn.
    const doubt = 0.05 * envelope(seconds, [CHANGE - 0.55, CHANGE - 0.3, CHANGE - 0.15, CHANGE + 0.05]);
    place.set(away * nearer, high * nearer, up + 4.4 * come * (1 - come));
    place.lerpVectors(home, place, there);
    place.x += Math.sin(seconds * 70) * doubt;
    turn.copy(pose).slerp(facing, come).premultiply(spin.setFromAxisAngle(upright, whirl * ease((seconds - CHANGE + 0.3) / 0.7) + Math.sin(seconds * 58) * doubt));
    figure.move(place, turn, 1 + (size - 1) * there, light);
  };

  return {
    destroy() {
      stage.scene.position.set(0, 0, 0);
      blackout.dispose();
      kit.destroy();
    },
    draw(seconds, { width, height, unit }) {
      const span = { width: width / unit, height: height / unit };
      if (forms && !hasChanged && seconds > CHANGE) {
        hasChanged = true;
        travellers.forEach((traveller, index) => {
          traveller.figure.show(false);
          Object.assign(traveller, { figure: forms[index] });
          traveller.figure.show(true);
        });
      }
      const [grown, away] = [grownAt(seconds), sunAt(seconds)];
      const up = HEIGHTS.sun + (HEIGHTS.moon - HEIGHTS.sun) * grown;
      const nearer = lowered(up, span) / lowered(HEIGHTS.sun, span);
      // The gold of the sun stays behind the moon: all that goes past it is white.
      const dark = darkAt(seconds);
      blackout.set(dark);
      send(sun, seconds, { away, up: HEIGHTS.sun, size: TOGETHER + (SIZES.sun - TOGETHER) * grown }, TAU, 1 - 0.92 * dark);
      send(moon, seconds, {
        away: away + side * gapAt(seconds), up, size: (TOGETHER + (SIZES.moon - TOGETHER) * grown) * nearer, nearer,
      }, -TAU);
      const { x, y } = theatre.shakenBy(seconds);
      stage.scene.position.set(x, y, 0);
      theatre.draw(seconds, span);
      return seconds < LASTS;
    },
  };
}
