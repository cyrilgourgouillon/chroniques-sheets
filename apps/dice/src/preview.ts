import { pairedOff, type DiceSetId } from '@chroniques/dice-3d';
import { loadThrow, type DiceTable } from '@chroniques/dice-react';
import type { LyingDie, PickUp, ThrowGesture } from '@chroniques/dice-3d/interactive';
import {
  createDiceStage, createDieFigure, createDieMaterials, createGlow, layoutTable, restingSpots, type DieFigure,
} from '@chroniques/dice-3d/studio';

type DieResult = Parameters<typeof createDieFigure>[0];
type Pose = LyingDie['seen'];
/** One solid, and the die of the selection that it is, or a half of it for a d100. */
type Solid = DieResult & { place: number };

/** How long the dice take to go where they wait, when others come or leave. */
const ARRANGES_MS = 300;
/** A die that joins the others falls from there, in die radii. */
const JOINS_FROM = 3.2;
const TURNS = [-0.12, 0.18, -0.24, 0.09];

// Display the faces that identify the dice. No random draw until launch.
function displayDice(dice: readonly number[], set: DiceSetId): (Solid & { isSecond?: boolean })[] {
  const solids = dice.flatMap((sides, place): Solid[] => {
    if (sides === 100) {
      return (['tens', 'ones'] as const).map((percentile) => ({
        sides: 10, value: 0, dropped: false, percentile, place,
      }));
    }
    return [{
      sides, value: sides, dropped: false, place,
    }];
  });
  return pairedOff(set, solids);
}

/** The dice of a throw that has ended, solid by solid, each of them taken once. */
function createLeftovers(table: DiceTable | null) {
  const left = table?.dice.flatMap(({ sides }, die) => (sides === 100
    ? table.lying[die].map((lying, half) => ({ kind: half ? '10-ones' : '10-tens', lying }))
    : table.lying[die].map((lying) => ({ kind: `${sides}-`, lying })))) ?? [];
  return ({ sides, percentile }: DieResult) => {
    const at = left.findIndex(({ kind }) => kind === `${sides}-${percentile ?? ''}`);
    return at < 0 ? undefined : left.splice(at, 1)[0].lying;
  };
}

export interface Selection {
  dice: readonly number[];
  size: number;
}

interface Slot {
  die: Solid & { isSecond?: boolean };
  figure: DieFigure;
  shadow: ReturnType<ReturnType<typeof createGlow>['add']>;
  /** Where it goes, and where it comes from. */
  home?: Pose;
  way?: { from: Pose; since: number; hop: number; renumber?: (progress: number) => void };
}

interface PreviewOptions {
  /** What the last throw left there. */
  table: DiceTable | null;
  isStill: boolean;
  labelOf: (sides: number) => string;
  onTouch: () => void;
  onThrow: (gesture: ThrowGesture) => void;
}

const eased = (share: number) => share * share * (3 - 2 * share);

/** The dice of the next roll, lying on the velvet. They can be taken from there, and they leave from there. */
export function createPreview(node: HTMLElement, set: DiceSetId, {
  table, isStill, labelOf, onTouch, onThrow,
}: PreviewOptions) {
  const stage = createDiceStage(node);
  const materials = createDieMaterials(node, set);
  const shadows = createGlow([18, 9, 5], { core: 0.3 });
  const slots: Slot[] = [];
  let takeLeftover = createLeftovers(table);
  let layout = layoutTable(1, 1, 1, 1);
  let selection: Selection = { dice: [], size: 100 };
  let createPickUp: typeof import('@chroniques/dice-3d/interactive')['createPickUp'] | undefined;
  let pickUp: PickUp | undefined;
  let frame = 0;
  let isFirst = true;
  let isOver = false;

  function remove({ figure, shadow }: Slot) {
    figure.destroy();
    shadows.remove(shadow);
  }

  const poseOf = ({ object }: DieFigure): Pose => ({ position: object.position.toArray(), rotation: object.quaternion.clone() });

  /** Draws the scene at a given time. Returns whether another frame will differ. */
  function draw(now: number) {
    let isMoving = false;
    if (!pickUp?.isTaken) {
      slots.forEach(({ figure, home, way }, index) => {
        if (!home) return;
        const share = way ? Math.min(1, Math.max(0, now - way.since) / ARRANGES_MS) : 1;
        figure.follow(way?.from ?? home, home, eased(share));
        if (way) {
          figure.perform({ lift: Math.sin(Math.PI * share) * way.hop });
          way.renumber?.(eased(share));
        }
        if (share < 1) isMoving = true;
        else delete slots[index].way;
      });
    }
    isMoving = pickUp?.draw(now) || isMoving;
    slots.forEach(({ figure }) => { isMoving = figure.quiver(now / 1000) || isMoving; });
    stage.render();
    return isMoving;
  }
  function invalidate() {
    if (frame || isOver) return;
    frame = requestAnimationFrame((now) => {
      frame = 0;
      if (draw(now)) invalidate();
    });
  }

  /** Every die can be taken, and any of them takes the others along. */
  function offerHand() {
    pickUp?.destroy();
    pickUp = createPickUp?.(slots.map(({ figure, die }) => ({ figure, place: die.place, label: labelOf(die.percentile ? 100 : die.sides) })), {
      host: node,
      stage,
      // The button beside the formula does the same, once.
      isTabbable: false,
      getLayout: () => layout,
      invalidate,
      onTouch,
      onHold() {},
      onThrow,
    });
  }

  function arrange(isResized = false) {
    const { clientWidth: width, clientHeight: height } = node;
    if (!width || !height) return;
    const now = performance.now();
    const solids = displayDice(selection.dice, set);
    layout = layoutTable(width, height, solids.length, selection.size / 100);
    const spots = restingSpots(solids.length, layout);
    // Keep unchanged dice on the stage and render the whole selection in a single pass.
    slots.splice(solids.length).forEach(remove);
    solids.forEach((die, i) => {
      const slot = slots[i];
      const isKept = slot && slot.die.sides === die.sides && slot.die.percentile === die.percentile && slot.die.isSecond === die.isSecond;
      const known = isKept ? undefined : takeLeftover(die);
      if (!isKept) {
        if (slot) remove(slot);
        const shadow = shadows.add(stage.scene);
        const figure = createDieFigure(die, materials, shadow);
        stage.scene.add(figure.object);
        slots[i] = { die, figure, shadow };
      }
      const { figure } = slots[i];
      slots[i].die = die;
      const before = isKept ? poseOf(figure) : known?.seen;
      figure.rest(spots[i].x, spots[i].y);
      figure.perform({ turn: TURNS[i % TURNS.length] });
      const home = poseOf(figure);
      slots[i].home = home;
      if (isStill || isResized || (isFirst && !known)) {
        delete slots[i].way;
        return;
      }
      const [x, y, z] = home.position;
      slots[i].way = {
        from: before ?? { position: [x, y, z + JOINS_FROM], rotation: home.rotation },
        since: now,
        hop: known ? 1.1 : 0,
        renumber: known && figure.renumber(known.numbering),
      };
    });
    // What the last throw left is only there for the first dice that come after it.
    takeLeftover = createLeftovers(null);
    isFirst = false;
    stage.resize(layout.unit);
    offerHand();
    if (draw(now)) invalidate();
    stage.canvas.dataset.diceCount = String(solids.length);
  }

  stage.show();
  // The hand comes with the code of the throw. The dice are there before.
  if (!isStill) {
    loadThrow().then((module) => {
      if (isOver) return;
      createPickUp = module.createPickUp;
      offerHand();
      invalidate();
    }).catch(() => { /* Without a network, the button says so itself. */ });
  }
  return {
    show(next: Selection) {
      selection = next;
      arrange();
    },
    resize: () => arrange(true),
    /** What the next throw finds on the velvet, die by die. */
    readTable(): DiceTable {
      const lying = slots.map(({ figure, die }): LyingDie => {
        const seen = poseOf(figure);
        return {
          seen, rest: seen, numbering: figure.numbering.clone(), isSecond: die.isSecond,
        };
      });
      return {
        dice: selection.dice.map((sides) => ({ sides, value: sides, dropped: false })),
        lying: selection.dice.map((_, die) => lying.filter((__, solid) => slots[solid].die.place === die)),
      };
    },
    destroy() {
      isOver = true;
      cancelAnimationFrame(frame);
      pickUp?.destroy();
      slots.forEach(({ figure }) => figure.destroy());
      shadows.destroy();
      materials.destroy();
      stage.destroy();
    },
  };
}

export type PreviewScene = ReturnType<typeof createPreview>;
