import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import {
  InstancedMesh, Matrix4, Mesh, Scene, Vector3, type MeshBasicMaterial,
} from 'three';
import { DICE_SETS, type DiceSetId } from '../../model/diceSets';
import { TRIUMPH_LIGHT } from '../../model/triumphLight';
import { createCriticalSuccess } from '../criticalSuccess';
import type { DiceStage } from '../diceStage';
import type { DieFigure } from '../dieFigure';
import { pop, thrown } from './theatre';

const VIEW = { width: 1280, height: 720, unit: 54 };
/** The result is dismissed after 4.2 seconds: by then, everything is over. */
const [SHORTEST, LONGEST] = [3.4, 4.1];
const shims = { document: globalThis.document, Path2D: globalThis.Path2D };

/** Nothing is painted here: any brush does, and any colour. */
const brush: unknown = new Proxy(() => brush, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : brush), set: () => true });
before(() => Object.assign(globalThis, {
  document: { createElement: () => ({ width: 0, height: 0, getContext: () => brush }) },
  Path2D: class {},
}));
after(() => Object.assign(globalThis, shims));

function play(set: DiceSetId) {
  const scene = new Scene();
  const die = { object: { position: new Vector3(2, -1, 0.8) }, perform: () => {} };
  const effect = createCriticalSuccess({ scene } as unknown as DiceStage, die as unknown as DieFigure, set);
  return { scene, effect };
}

/** How large each piece of the scene is, those that cannot be seen left out. */
function sizesIn(scene: Scene) {
  const [matrix, size] = [new Matrix4(), new Vector3()];
  return scene.children.flatMap((object) => {
    if (!(object instanceof Mesh) || !object.visible || (object.material as MeshBasicMaterial).opacity < 0.03) return [];
    if (!(object instanceof InstancedMesh)) return object.geometry.drawRange.count === 0 ? [] : [Math.min(object.scale.x, object.scale.y)];
    return Array.from({ length: object.count }, (_, index) => {
      object.getMatrixAt(index, matrix);
      assert.ok(matrix.elements.every(Number.isFinite), 'a piece is lost');
      size.setFromMatrixScale(matrix);
      return Math.min(size.x, size.y);
    });
  }).filter((least) => least > 0.02);
}

test('each set celebrates in its own way, and leaves nothing behind', () => {
  DICE_SETS.forEach(({ id }) => {
    const { scene, effect } = play(id);
    for (let seconds = 0; seconds < SHORTEST; seconds += 0.1) {
      assert.equal(effect.draw(seconds, VIEW), true, `${id} stops at ${seconds}`);
      if (seconds > 0.9 && seconds < 2) assert.ok(sizesIn(scene).length > 4, `${id} is empty at ${seconds.toFixed(1)} s`);
    }
    // The last picture stays until the result is dismissed.
    assert.equal(effect.draw(LONGEST, VIEW), false, id);
    assert.deepEqual(sizesIn(scene), [], `${id} leaves something on the table`);
    effect.destroy();
    assert.equal(scene.children.length, 0, id);
  });
});

test('no set needs more than a few hundred pieces, on a few dozen layers', () => {
  DICE_SETS.forEach(({ id }) => {
    const { scene, effect } = play(id);
    const pieces = scene.children.reduce((sum, object) => sum + (object instanceof InstancedMesh ? object.count : 1), 0);
    assert.ok(pieces < 420 && scene.children.length < 30, `${id}: ${pieces} pieces, ${scene.children.length} layers`);
    effect.destroy();
  });
});

test('each set has its light, in a form that styles and paintings both read', () => {
  DICE_SETS.forEach(({ id }) => {
    const channels = TRIUMPH_LIGHT[id].split(' ').map(Number);
    assert.equal(channels.length, 3, id);
    assert.ok(channels.every((channel) => Number.isInteger(channel) && channel >= 0 && channel <= 255), id);
  });
});

test('what is thrown slows down and falls, what pops goes past its size and comes back', () => {
  const throwing = { angle: 0, speed: 10, weight: 2 };
  const [soon, later] = [thrown(throwing, 0.5), thrown(throwing, 1)];
  assert.ok(soon.x > later.x - soon.x);
  assert.ok(later.y < soon.y && soon.y < 0);
  assert.deepEqual([pop(-1), pop(0), Math.round(pop(1) * 1000)], [0, 0, 1000]);
  assert.ok(pop(0.6) > 1);
});
