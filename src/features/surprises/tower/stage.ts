import { Matrix4, Quaternion, Vector3 } from 'three';
import type { DiceSetId } from '@/features/dice/model';
import { CAMERA_HEIGHT, createDiceStage } from '@/features/dice/scene/diceStage';
import { createDieFigure, type DieFigure } from '@/features/dice/scene/dieFigure';
import { createDieMaterials } from '@/features/dice/scene/dieMaterials';
import { createGlow } from '@/features/dice/scene/glow';
import { setSceneTint } from '@/features/dice/scene/tinted';
import { prefersStillness } from '@/shared/utils/stillness';
import type { Tower, TowerDie } from './engine';
import { RADIUS, SHAPES, type Sides } from './shapes';
import { addSparks, specksOf } from './sparks';

/** How far the tower stands in front of the page, in die radii. Its shadow falls there. */
const DEPTH = 1.5;
/** The sparks fly in front of the dice. */
const SPARKS_AT = DEPTH + 1.1;
/** A die comes to the hand in so many seconds. */
const COMES_IN = 0.16;
/** What moves less than this is not worth another picture. */
const UNSEEN = 0.02;
/** From so far under the edge of the bar, in die radii, nothing of a die is left to see, its shadow included. */
const BEHIND = 3.5;
/** Their shadows fall one on the other: each of them is lighter than that of a die alone. */
const SHADE = 0.55;
const TOWARD = new Vector3(0, 0, 1);
const QUARTER = Math.PI / 2;

/** Where the bar is on the screen, and how large a die is there. In pixels. */
export interface Place {
  width: number;
  height: number;
  /** The top of the bar, from the top of the host. */
  floor: number;
  radius: number;
}

/** What is drawn of a die: it stays as it is when none of it changes. */
interface Shown {
  figure: DieFigure;
  /** Brings to the front the side from which its outline is that of the physics. */
  facing: Quaternion;
  since: number;
  at: readonly [x: number, y: number, angle: number, size: number];
  isHidden: boolean;
}

/** The real dice, seen from the front, on the edge of the bar. There is nothing else: the page is behind. */
export function createTowerStage(host: HTMLElement, set: DiceSetId) {
  const table = createDiceStage(host);
  const materials = createDieMaterials(host, set);
  const shadows = createGlow([18, 9, 5], { core: 0.3 });
  const facingOf = (sides: Sides) => {
    const { right, up, toward } = SHAPES[sides].view;
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(...right), new Vector3(...up), new Vector3(...toward))).invert();
  };
  const shown = new Map<TowerDie, Shown>();
  const [position, rotation] = [new Vector3(), new Quaternion()];
  let place: Place = {
    width: 1, height: 1, floor: 1, radius: 1,
  };
  let [isStale, wereFlying] = [true, false];
  const isStill = prefersStillness();
  /** Those of the last die that was put down, and since when. */
  let sparks: { of: TowerDie | null; since: number; flight: ReturnType<typeof addSparks> } | undefined;
  // They keep their own colours, whatever the last scene was dyed with.
  setSceneTint(null);
  // Out of sight, for the first ones not to wait for their shader.
  if (!isStill) sparks = { of: null, since: 0, flight: addSparks(table.scene, specksOf([{ x: 0, y: 1e5 }], '')) };

  /** Each die that lands gives some, once. */
  const strike = (tower: Tower) => {
    const newest = tower.dice[tower.dice.length - 1];
    if (isStill || !tower.touched.length || sparks?.of === newest) return;
    const flight = addSparks(table.scene, specksOf(tower.touched, shown.get(newest)?.figure.gem.ramp.at(-2) ?? ''));
    // The last ones only leave now: their shader stays ready.
    sparks?.flight.destroy();
    sparks = { of: newest, since: tower.time, flight };
  };

  const add = (die: TowerDie, now: number): Shown => {
    const figure = createDieFigure({ sides: die.sides, value: 1, dropped: false }, materials, shadows.add(table.scene));
    table.scene.add(figure.object);
    const facing = facingOf(die.sides);
    figure.landOn(Math.floor(Math.random() * die.sides));
    if (die.sides === 6) {
      // A cube is the same on its four sides: it may as well come with its number the right way up.
      figure.move(position.set(0, 0, 0), rotation.setFromAxisAngle(TOWARD, -die.angle).multiply(facing), 1);
      facing.premultiply(rotation.setFromAxisAngle(TOWARD, Math.round(figure.askew() / QUARTER) * QUARTER));
    }
    const added: Shown = {
      figure, facing, since: now, at: [NaN, NaN, NaN, NaN], isHidden: false,
    };
    shown.set(die, added);
    return added;
  };

  return {
    show: table.show,
    resize(next: Place) {
      place = next;
      table.resize(next.radius);
      isStale = true;
    },
    draw(tower: Tower) {
      const {
        width, height, floor, radius,
      } = place;
      // What stands in front of the page looks larger than it is, and further from the middle.
      const away = (Math.max(width, height) / radius) * CAMERA_HEIGHT;
      const nearer = (away - DEPTH) / away;
      tower.dice.forEach((die) => {
        const known = shown.get(die) ?? add(die, tower.time);
        const { figure, facing, since } = known;
        const came = Math.min(1, (tower.time - since) / COMES_IN);
        const size = nearer * (0.3 + 0.7 * came);
        const low = (die.y + tower.lift) / RADIUS;
        // Behind the bar, there is no need to draw it.
        const isHidden = low > BEHIND;
        if (isHidden !== known.isHidden) {
          known.isHidden = isHidden;
          figure.show(!isHidden);
          isStale = true;
        }
        if (isHidden) return;
        const at = [
          nearer * (die.x / RADIUS),
          nearer * ((height / 2 - floor) / radius - low),
          die.angle,
          size,
        ] as const;
        const hasMoved = !at.every((value, index) => Math.abs(value - known.at[index]) * radius < UNSEEN);
        if (hasMoved || isStale) {
          known.at = at;
          figure.move(position.set(at[0], at[1], DEPTH), rotation.setFromAxisAngle(TOWARD, -at[2]).multiply(facing), size, SHADE);
          isStale = true;
        }
        // Made of jelly, it still trembles for a while.
        if (figure.quiver(tower.time)) isStale = true;
      });
      strike(tower);
      if (sparks) {
        const near = (away - SPARKS_AT) / away;
        const isFlying = sparks.flight.draw(tower.time - sparks.since, { y: near * ((height / 2 - floor) / radius - tower.lift / RADIUS), z: SPARKS_AT, size: near });
        // One more picture once they are out, without them.
        if (isFlying || wereFlying) isStale = true;
        wereFlying = isFlying;
      }
      if (isStale) table.render();
      isStale = false;
    },
    destroy() {
      shown.forEach(({ figure }) => figure.destroy());
      sparks?.flight.destroy();
      shadows.destroy();
      materials.destroy();
      table.destroy();
    },
  };
}
