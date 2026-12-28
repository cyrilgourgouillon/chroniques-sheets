import { pairedOff, type DiceSetId } from '@chroniques/dice-3d';
import {
  createDiceStage, createDieFigure, createDieMaterials, createGlow, layoutTable, restingSpots, type DieFigure,
} from '@chroniques/dice-3d/studio';

import type { Shape } from './Box';

type DieResult = Parameters<typeof createDieFigure>[0];

// Display the faces that identify the dice. No random draw until launch.
function displayDice(dice: number[], set: DiceSetId) {
  const solids = dice.flatMap((sides): DieResult[] => {
    if (sides === 100) {
      return [
        {
          sides: 10, value: 0, dropped: false, percentile: 'tens',
        },
        {
          sides: 10, value: 0, dropped: false, percentile: 'ones',
        },
      ];
    }
    return [{ sides, value: sides, dropped: false }];
  });
  return pairedOff(set, solids);
}

interface Selection {
  dice: number[];
  size: number;
  shape: Shape;
}

export function createPreview(node: HTMLButtonElement, set: DiceSetId) {
  const stage = createDiceStage(node);
  const materials = createDieMaterials(node, set);
  const shadows = createGlow([0, 0, 0], { core: 0.3 });
  const slots: { die: DieResult; figure: DieFigure; shadow: ReturnType<typeof shadows.add> }[] = [];

  function remove({ figure, shadow }: typeof slots[number]) {
    figure.destroy();
    shadows.remove(shadow);
  }

  function draw({ dice, size, shape }: Selection) {
    const { clientWidth: width, clientHeight: height } = node;
    if (!width || !height) return;
    const solids = displayDice(dice, set);
    const layout = layoutTable(width, height, solids.length, size / 100, shape === 'hexagon');
    const spots = restingSpots(solids.length, layout);
    // Keep unchanged dice on the stage and render the whole selection in a single pass.
    slots.splice(solids.length).forEach(remove);
    solids.forEach((die, i) => {
      const slot = slots[i];
      if (!slot || slot.die.sides !== die.sides || slot.die.percentile !== die.percentile || slot.die.isSecond !== die.isSecond) {
        if (slot) remove(slot);
        const shadow = shadows.add(stage.scene);
        const figure = createDieFigure(die, materials, shadow);
        stage.scene.add(figure.object);
        slots[i] = { die, figure, shadow };
      }
      const { figure } = slots[i];
      figure.rest(spots[i].x, spots[i].y);
      figure.perform({ turn: [-0.12, 0.18, -0.24, 0.09][i % 4] });
    });
    stage.resize(layout.unit);
    stage.render();
    stage.canvas.dataset.diceCount = String(solids.length);
  }

  stage.show();
  return {
    draw,
    destroy() {
      slots.forEach(({ figure }) => figure.destroy());
      shadows.destroy();
      materials.destroy();
      stage.destroy();
    },
  };
}

export type PreviewScene = ReturnType<typeof createPreview>;
