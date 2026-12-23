import { Object3D, Quaternion, Vector3 } from 'three';
import {
  createEffectKit, envelope, TAU, type CriticalEffect,
} from './criticalEffect';
import type { DiceStage } from './diceStage';
import type { DieFigure } from './dieFigure';
import { addShockwave } from './triumphs/decor';
import { paintSpot } from './triumphs/props';
import {
  addStars, ease, lowered, playEclipse,
} from './triumphs/sky';
import { createTheatre } from './triumphs/theatre';

/** They meet, one hides the other, and the sky opens. Then each goes back to where it had fallen. `Flash.css` keeps the same time. */
const [MEETS, BITES, TOTAL, PARTS, BACK] = [1.25, 1.45, 2.75, 4.5, 5.5];
const LASTS = 5.7;
const CHANGE = 0.35;
/** How large the two dice get, and how high. The moon is a little wider than the sun: it has to hide it. */
const SIZES = { sun: 1.9, moon: 2.04 };
const HEIGHTS = { sun: 1.6, moon: 5 };
/** How far apart they are when they meet, in die radii. */
const APART = 4.4;
/** The eclipse behind them, wide enough for what the shape of the dice leaves in the light. */
const SKY_SIZE = 4.15;

interface Traveller {
  figure: DieFigure;
  /** Where it had fallen. */
  home: Vector3;
  pose: Quaternion;
  /** By how much it has to turn for its number to be read. */
  askew: number;
}

export type Pair = readonly [sun: DieFigure, moon: DieFigure];

/**
 * The die of the sun and the one of the moon, wherever they fell. Dice of another matter turn into them: `forms` are
 * then those that take their place. `onPart` is called when they let go of each other.
 */
export function createConjunction(stage: DiceStage, figures: Pair, { forms, high = 0, onPart }: {
  forms?: Pair;
  /** Above the middle of the view, to leave room for what is said under it. */
  high?: number;
  onPart?: () => void;
} = {}): CriticalEffect {
  const kit = createEffectKit(stage.scene);
  const travellers = figures.map((figure): Traveller => ({
    figure, home: figure.object.position.clone(), pose: figure.object.quaternion.clone(), askew: figure.askew(),
  }));
  const [sun, moon] = travellers;
  const heading = Math.atan2(moon.home.y - sun.home.y, moon.home.x - sun.home.x);
  const meeting = new Object3D();
  meeting.position.y = high;
  const theatre = createTheatre(kit, meeting, { reflections: stage.scene.environment });
  /** Where the moon is, along its way, from the one side of the sun to the other. */
  const along = (seconds: number) => {
    if (seconds < TOTAL) return 1 - ease((seconds - BITES) / (TOTAL - BITES));
    return -ease((seconds - PARTS + 0.25) / 0.9);
  };
  addStars(theatre, 150, (seconds) => envelope(seconds, [BITES + 0.5, TOTAL + 0.2, PARTS, BACK]));
  playEclipse(theatre, {
    size: SKY_SIZE,
    // The dice play the sun and the moon: only what surrounds them is left.
    moonAt: (seconds) => (seconds > TOTAL - 0.3 && seconds < PARTS + 0.1 ? [Math.cos(heading) * along(seconds) * 0.9, Math.sin(heading) * along(seconds) * 0.9] : null),
    sunlight: (seconds) => 0.8 * envelope(seconds, [MEETS - 0.3, BITES, BITES + 0.5, TOTAL]) + 0.6 * envelope(seconds, [PARTS - 0.1, PARTS + 0.15, PARTS + 0.3, BACK]),
    corona: (seconds) => envelope(seconds, [TOTAL - 0.06, TOTAL + 0.35, PARTS - 0.1, PARTS + 0.35]),
    sparks: [[TOTAL - 0.05, heading + Math.PI], [PARTS, heading]],
    isGrand: true,
    isPlayed: true,
  });
  theatre.strike({ at: TOTAL, shake: 0.14 });
  [0, 0.22].forEach((late) => addShockwave(theatre, {
    at: TOTAL + late, light: late ? '176 190 255' : '255 226 178', reach: 32, lasts: 1.1, strength: late ? 0.5 : 0.85,
  }));

  // Each of them in a flash, softened, as it turns into what it was all along.
  if (forms) {
    const light = paintSpot('255 240 214', 0.3);
    travellers.forEach(({ home }) => theatre.sheet({
      map: light, additive: true, isWide: true, order: 8, z: 1.8,
    }, (seconds) => ({
      x: home.x, y: home.y, width: 5.5, opacity: 0.95 * envelope(seconds, [CHANGE - 0.16, CHANGE, CHANGE + 0.06, CHANGE + 0.42]),
    })));
  }

  let hasChanged = false;
  let hasParted = false;
  const [place, turn, spin] = [new Vector3(), new Quaternion(), new Quaternion()];
  const upright = new Vector3(0, 0, 1);
  const send = ({
    figure, home, pose, askew,
  }: Traveller, seconds: number, [away, up]: readonly [number, number], size: number, quarter: number, nearer: number) => {
    const come = ease((seconds - 0.25) / (MEETS - 0.25));
    const there = come * (1 - ease((seconds - PARTS - 0.15) / (BACK - PARTS - 0.15)));
    // They tremble before they give in.
    const doubt = 0.05 * envelope(seconds, [0, 0.12, 0.25, 0.4]);
    place.set(Math.cos(heading) * away * nearer, (high + Math.sin(heading) * away) * nearer, up);
    place.lerpVectors(home, place, there);
    place.x += Math.sin(seconds * 70) * doubt;
    turn.copy(pose).premultiply(spin.setFromAxisAngle(upright, askew * come + quarter * there + Math.sin(seconds * 58) * doubt));
    figure.move(place, turn, 1 + (size - 1) * there);
  };

  return {
    destroy() {
      stage.scene.position.set(0, 0, 0);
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
      if (!hasParted && seconds > PARTS + 0.5) {
        hasParted = true;
        onPart?.();
      }
      send(sun, seconds, [0, HEIGHTS.sun], SIZES.sun, TAU, 1);
      // Seen from above, the closest one looks larger, and further from the middle.
      const nearer = lowered(HEIGHTS.moon, span) / lowered(HEIGHTS.sun, span);
      send(moon, seconds, [APART * along(seconds) * (seconds < TOTAL ? 1 : 0.9), HEIGHTS.moon], SIZES.moon * nearer, -TAU, nearer);
      const { x, y } = theatre.shakenBy(seconds);
      stage.scene.position.set(x, y, 0);
      theatre.draw(seconds, span);
      return seconds < LASTS;
    },
  };
}
