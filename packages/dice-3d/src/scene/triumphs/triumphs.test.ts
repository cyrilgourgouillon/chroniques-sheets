import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import {
  Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Scene, Vector3, type MeshStandardMaterial, type ShaderMaterial,
} from 'three';
import { DICE_SETS, gemOfDie, type DiceSetId } from '../../model/diceSets';
import { getDieMesh } from '../../model/dieMesh';
import { RESIN } from '../../model/gems';
import { TRIUMPH_LIGHT } from '../../model/triumphLight';
import {
  ARRIVES, centreOf, comeTo, makeRoom,
} from '../centre';
import { createConjunction } from '../conjunction';
import { createCriticalFailure } from '../criticalFailure';
import { createCriticalSuccess } from '../criticalSuccess';
import { DISASTERS } from '../disasters';
import { playBadly } from '../disasters/billiards';
import { roomFor, tossed } from '../disasters/mishaps';
import { createDieGeometry } from '../dieGeometry';
import type { DiceStage } from '../diceStage';
import type { DieFigure } from '../dieFigure';
import {
  BALL, BLACK, playWell, pocketsOf, RACK,
} from './billiards';
import { spreadAt } from './hoard';
import { breakDie } from './pieces';
import { pop, thrown } from './theatre';
import { HIDDEN, MOON, uncovered } from './totality';

const VIEW = { width: 1280, height: 720, unit: 54 };
/** The result is dismissed after 4.56 seconds, the way to the middle included: by then, everything is over. */
const [SHORTEST, LONGEST] = [3.4 + ARRIVES, 4.1 + ARRIVES];
const shims = { document: globalThis.document, Path2D: globalThis.Path2D };

/** Nothing is painted here: any brush does, and any colour. */
const brush: unknown = new Proxy(() => brush, { get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : brush), set: () => true });
before(() => Object.assign(globalThis, {
  document: { createElement: () => ({ width: 0, height: 0, getContext: () => brush }) },
  Path2D: class {},
}));
after(() => Object.assign(globalThis, shims));

/** A d20 with its faces, for the effects that take it apart. */
function layDie(x = 2, y = -1) {
  const paint = new MeshBasicMaterial();
  const object = new Group().add(new Mesh(createDieGeometry(getDieMesh(20, 20).faces, gemOfDie('gems', 20, 0), RESIN), [paint, paint]));
  object.position.set(x, y, 0.8);
  return {
    object,
    perform: () => {},
    askew: () => 0.7,
    setFinish: () => {},
    squeeze: () => {},
    gem: gemOfDie('jelly', 20, 0),
    show: (visible: boolean) => { object.visible = visible; },
    move: (position: Vector3, rotation: Quaternion, size: number) => {
      object.position.copy(position);
      object.quaternion.copy(rotation);
      object.scale.setScalar(size);
    },
  };
}

function play(set: DiceSetId, {
  isFailure = false, view = VIEW, x = 2, y = -1,
}: { isFailure?: boolean; view?: typeof VIEW; x?: number; y?: number } = {}) {
  const scene = new Scene();
  const [stage, die] = [{ scene } as unknown as DiceStage, layDie(x, y) as unknown as DieFigure];
  return { scene, effect: isFailure ? createCriticalFailure(stage, die, view, set) : createCriticalSuccess(stage, die, view, set) };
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

/** All that the eye can follow in the scene: where each piece is, how it is painted, and what its painting is told. */
function stateOf(scene: Scene) {
  const matrix = new Matrix4();
  return new Map(scene.children.flatMap((object): [string, readonly number[]][] => {
    if (!(object instanceof Mesh) || !object.visible || object.geometry.drawRange.count === 0) return [];
    const materials = [object.material].flat() as (MeshBasicMaterial & Partial<ShaderMaterial & MeshStandardMaterial>)[];
    if (materials.every(({ opacity }) => opacity < 0.03) || Math.min(object.scale.x, object.scale.y) < 0.02) return [];
    object.updateMatrix();
    const pieces = object instanceof InstancedMesh ? Array.from({ length: object.count }, (_, index) => {
      object.getMatrixAt(index, matrix);
      return matrix.elements[0] ** 2 + matrix.elements[1] ** 2 < 0.0004 ? 0 : [...matrix.elements];
    }).flat() : [];
    if (object instanceof InstancedMesh && pieces.every((value) => value === 0)) return [];
    // It has left, and nobody follows it there.
    if (Math.abs(object.position.x) > VIEW.width / VIEW.unit / 2 + 1.5) return [];
    // What is folded or broken moves by its points.
    const points = object.geometry.getAttribute('position');
    const shape = 'instanceCount' in object.geometry ? [] : [0, 1, 2].map((axis) => Array.from({ length: points.count }, (_, index) => points.getComponent(index, axis) * (1 + (index % 7) * 0.1)).reduce((sum, value) => sum + value, 0) / 20);
    const paints = materials.flatMap(({
      opacity, color, uniforms = {}, vertexShader = '', fragmentShader = '', envMapRotation,
    }) => [
      opacity, ...(color ? color.toArray() : []), ...(envMapRotation ? [envMapRotation.x, envMapRotation.y, envMapRotation.z] : []),
      // A painting that never reads the time does not move with it.
      ...Object.entries(uniforms).flatMap(([name, { value }]) => (typeof value === 'number' && (vertexShader + fragmentShader).split(name).length > 2 ? [value] : [])),
    ]);
    return [[object.uuid, [...object.matrix.elements, ...pieces, ...shape, ...paints]]];
  }));
}

/** What has changed in the scene between two of its states, and by how much at most. */
function movedBetween(earlier: Map<string, readonly number[]>, later: Map<string, readonly number[]>) {
  return [...new Set([...earlier.keys(), ...later.keys()])].reduce((most, id) => {
    const [was, is] = [earlier.get(id), later.get(id)];
    return Math.max(most, was && is ? was.reduce((worst, value, index) => Math.max(worst, Math.abs(value - is[index])), 0) : 1);
  }, 0);
}

test('a scene stops once nothing moves in it any more, or it would freeze before the eyes of the player', () => {
  const problems = DICE_SETS.flatMap(({ id }) => [true, false].map((isFailure) => ({ id, isFailure }))).flatMap(({ id, isFailure }) => {
    const { scene, effect } = play(id, { isFailure });
    let last = 0;
    while (last < LONGEST && effect.draw(last, VIEW)) last += 1 / 60;
    const [there, atTheEnd] = [sizesIn(scene), stateOf(scene)];
    effect.draw(last + 0.3, VIEW);
    const moved = movedBetween(atTheEnd, stateOf(scene));
    effect.destroy();
    const name = `${id}, on a ${isFailure ? 1 : 20}`;
    if (last >= LONGEST) return isFailure && moved > 0.03 ? [] : [`${name}: it never stops, and nothing moves`];
    return [
      ...(moved < 0.03 ? [] : [`${name}: something still moves when it stops, at ${(last - ARRIVES).toFixed(2)} s, by ${moved.toFixed(2)}`]),
      // What a 20 has brought is gone by then. A 1 may leave something on the table.
      ...(isFailure || !there.length ? [] : [`${name}: ${there.length} pieces are cut before they have faded`]),
    ];
  });
  assert.deepEqual(problems, []);
});

test('each set celebrates in its own way, and leaves nothing behind', () => {
  DICE_SETS.forEach(({ id }) => {
    const { scene, effect } = play(id);
    for (let seconds = 0; seconds < SHORTEST; seconds += 0.1) {
      assert.equal(effect.draw(seconds, VIEW), true, `${id} stops at ${seconds}`);
      // One picture may hold most of it: a page, a sky, thousands of grains.
      if (seconds > 1.2 && seconds < 2.3) assert.ok(sizesIn(scene).length > 2, `${id} is empty at ${seconds.toFixed(1)} s`);
    }
    // The last picture stays until the result is dismissed.
    assert.equal(effect.draw(LONGEST, VIEW), false, id);
    assert.deepEqual(sizesIn(scene), [], `${id} leaves something on the table`);
    effect.destroy();
    assert.equal(scene.children.length, 0, id);
  });
});

test('each set misses in its own way, faster than it celebrates, and takes everything back', () => {
  DICE_SETS.filter(({ id }) => id !== 'gems').forEach(({ id }) => {
    assert.ok(DISASTERS[id], `${id} has nothing of its own`);
    // Wherever the die lies, on a wide screen as on a phone.
    for (const [view, x, y] of [[VIEW, 2, -1], [{ width: 390, height: 844, unit: 39 }, -3.4, 8], [{ width: 844, height: 390, unit: 39 }, 8, -3]] as const) {
      const { scene, effect } = play(id, {
        isFailure: true, view, x, y,
      });
      let last = 0;
      while (last < LONGEST && effect.draw(last, view)) {
        if (last > 1.3 && last < 2.1) assert.ok(sizesIn(scene).length > 0, `${id} is empty at ${last.toFixed(1)} s`);
        last += 0.05;
      }
      // Those that are still alive by then go on until they are sent away.
      assert.ok(last > 2.4 + ARRIVES && (last < 3.5 + ARRIVES || last >= LONGEST), `${id} lasts ${last.toFixed(2)} s`);
      // What is left on the table does not move any more, and nobody has lost it.
      sizesIn(scene);
      effect.destroy();
      assert.equal(scene.children.length, 0, id);
      assert.deepEqual(scene.position.toArray(), [0, 0, 0], id);
    }
  });
});

test('no failure needs more than a thousand pieces, and only one of them needs so many', () => {
  DICE_SETS.forEach(({ id }) => {
    const { scene, effect } = play(id, { isFailure: true });
    const pieces = scene.children.reduce((sum, object) => sum + (object instanceof InstancedMesh ? object.count : 1), 0);
    assert.ok(pieces < (id === 'bone' ? 1050 : 420) && scene.children.length < 34, `${id}: ${pieces} pieces, ${scene.children.length} layers`);
    effect.destroy();
  });
});

test('a scene plays around the die, and never takes the whole screen: only an eclipse does', () => {
  // The rain of code falls all over the page, and the sky of the night has no edge: these two are meant to.
  DICE_SETS.filter(({ id }) => !['eclipse', 'code', 'night'].includes(id)).forEach(({ id }) => {
    [false, true].forEach((isFailure) => {
      const { scene, effect } = play(id, { isFailure });
      for (let seconds = 0; seconds < SHORTEST && effect.draw(seconds, VIEW); seconds += 0.1) {
        scene.children.forEach((object) => {
          if (!(object instanceof Mesh) || object instanceof InstancedMesh || !object.visible || (object.material as MeshBasicMaterial).opacity < 0.03) return;
          // Something may cross it, as long as it is thin.
          const wide = Math.min(Math.abs(object.scale.x), Math.abs(object.scale.y));
          assert.ok(wide < 17, `${id}${isFailure ? ' 1' : ' 20'}: ${wide.toFixed(1)} at ${seconds.toFixed(1)} s`);
        });
      }
      effect.destroy();
    });
  });
});

test('a broken die keeps all of its skin, whole or in smaller pieces', () => {
  const { object } = layDie();
  const areaOf = (broken: NonNullable<ReturnType<typeof breakDie>>) => broken.pieces.reduce((sum, { from }) => {
    const [a, b, c] = [0, 1, 2].map((corner) => new Vector3().fromArray(broken.places, (from + corner) * 3));
    return sum + b.sub(a).cross(c.sub(a)).length() / 2;
  }, 0);
  const [whole, cut] = [breakDie(object)!, breakDie(object, () => 3)!];
  assert.deepEqual([whole.pieces.length, cut.pieces.length], [20, 60]);
  assert.ok(Math.abs(areaOf(whole) - areaOf(cut)) < 0.001);
});

test('the moon hides the sun little by little, and all of it for a while', () => {
  const steps = Array.from({ length: 60 }, (_, step) => uncovered(step * 0.04));
  assert.deepEqual([uncovered(0), uncovered(HIDDEN), uncovered(1 + MOON), uncovered(5)], [0, 0, 1, 1]);
  assert.ok(steps.every((left, step) => step === 0 || left >= steps[step - 1]) && steps.every((left) => left >= 0 && left <= 1));
  // Halfway, there is still more of it than one would think.
  assert.ok(uncovered(1) > 0.55 && uncovered(1) < 0.65, String(uncovered(1)));
});

test('what is tossed bounces once, and lies still', () => {
  const path = { up: 6, from: 0.8, rest: 0.1 };
  assert.ok(tossed(path, 0.25).high > 1);
  assert.deepEqual([tossed(path, 0).high, tossed(path, 3).high], [0.8, 0.1]);
  const highs = Array.from({ length: 200 }, (_, step) => tossed(path, step * 0.02).high);
  assert.ok(highs.every((high) => high >= 0.1 - 1e-9));
});

test('a scene plays in the middle of the view, clear of the result as far as it needs to be', () => {
  // Room for both: right in the middle.
  assert.deepEqual(centreOf({
    width: 1920, height: 1080, unit: 50, card: 236,
  }), { x: 0, y: 0 });
  const raised = centreOf({ ...VIEW, card: 236 });
  assert.ok(raised.x === 0 && raised.y > 1.5 && raised.y < 2.5, String(raised.y));
  assert.equal(centreOf({ ...VIEW, card: -236 }).y, -raised.y);
  // Nothing to keep clear of.
  assert.equal(centreOf(VIEW).y, 0);
  // Low views: halfway between the edge and the card, and no further.
  assert.ok(centreOf({
    width: 844, height: 390, unit: 39, card: 236,
  }).y <= 236 / 39 / 2);
});

test('the die comes to the middle in a hop, before anything else shows', () => {
  const [centre, die] = [{ x: 0, y: 2 }, layDie(-8, -4)];
  const wayAt = comeTo(centre, die as unknown as DieFigure);
  assert.deepEqual(wayAt(0), {
    x: 0, y: 0, turn: 0, lift: 0,
  });
  assert.ok(wayAt(ARRIVES / 2).lift > 1);
  for (const later of [ARRIVES, 3]) {
    assert.deepEqual(wayAt(later), {
      x: 8, y: 6, turn: 0.7, lift: 0,
    });
  }
  DICE_SETS.filter(({ id }) => id !== 'gems').forEach(({ id }) => [false, true].forEach((isFailure) => {
    const { scene, effect } = play(id, { isFailure, x: -8, y: -4 });
    effect.draw(ARRIVES / 2, VIEW);
    assert.deepEqual(sizesIn(scene), [], `${id}, ${isFailure ? 1 : 20}, starts too early`);
    effect.destroy();
  }));
});

test('the other dice step aside, when they are in the way', () => {
  const asideAt = (x: number, y: number) => {
    const { x: left, y: up } = makeRoom({ x: 0, y: 1 }, layDie(x, y) as unknown as DieFigure);
    return Math.hypot(x + left, y + up - 1);
  };
  assert.ok(Math.abs(asideAt(1, 1) - 2.8) < 0.001 && Math.abs(asideAt(0, 1) - 2.8) < 0.001);
  assert.equal(asideAt(5, 1), 5);
});

test('words never cover the die, and stay on the screen', () => {
  for (const [width, height] of [[23.7, 13.3], [10, 21.6], [21.6, 10], [11.8, 7.4], [16, 16.1]]) {
    for (let x = -width / 2 + 1; x <= width / 2 - 1; x += 1.7) {
      for (let y = -height / 2 + 1; y <= height / 2 - 1; y += 1.1) {
        for (const shape of [1024 / 560, 70 / 26]) {
          const place = roomFor({ x, y }, { width, height }, { shape, large: 11 });
          const [wide, high] = [place.width / 2, place.width / shape / 2];
          const where = `${width}x${height}, die ${x.toFixed(1)} ${y.toFixed(1)}: ${JSON.stringify(place)}`;
          assert.ok(Math.abs(place.x) + wide <= width / 2 + 0.01 && Math.abs(place.y) + high <= height / 2 + 0.01, `off screen, ${where}`);
          assert.ok(Math.abs(place.x - x) > wide + 0.7 || Math.abs(place.y - y) > high + 0.7, `over the die, ${where}`);
          assert.ok(place.width > 3, `too small, ${where}`);
        }
      }
    }
  }
});

test('two dice meet side by side, become the sun and the moon, and go back to where they fell', () => {
  const scene = new Scene();
  const [sun, moon, ...forms] = [layDie(-6, 2), layDie(5, -3), layDie(), layDie()];
  const effect = createConjunction({ scene } as unknown as DiceStage, [sun, moon] as unknown as [DieFigure, DieFigure], { forms: forms as unknown as [DieFigure, DieFigure] });
  const [closest, home] = [[] as number[], forms.map(() => new Vector3())];
  for (let seconds = 0; seconds < 6.1; seconds += 0.05) {
    assert.equal(effect.draw(seconds, VIEW), true, `stops at ${seconds}`);
    if (seconds > 0.8 && seconds < 0.9) {
      // Both numbers can be read, on one line, before anything else happens.
      const [{ x: left, y: one }, { x: right, y: other }] = [sun.object.position, moon.object.position];
      assert.ok(Math.abs(left + right) < 0.01 && Math.abs(one - other) < 0.01 && right - left > 2 * sun.object.scale.x, `${left} and ${right}`);
      assert.ok(sun.object.visible && moon.object.visible, 'they have changed already');
    }
    closest.push(Math.hypot(forms[0].object.position.x - forms[1].object.position.x, forms[0].object.position.y - forms[1].object.position.y));
  }
  assert.equal(effect.draw(6.2, VIEW), false);
  assert.ok(Math.min(...closest) < 0.01, 'one never hides the other');
  assert.deepEqual([sun.object.visible, moon.object.visible, forms[0].object.visible, forms[1].object.visible], [false, false, true, true]);
  forms.forEach(({ object }, index) => home[index].copy(object.position));
  assert.ok(home[0].distanceTo(new Vector3(-6, 2, 0.8)) < 0.01 && home[1].distanceTo(new Vector3(5, -3, 0.8)) < 0.01);
  assert.ok(forms.every(({ object }) => Math.abs(object.scale.x - 1) < 0.001));
  assert.deepEqual(sizesIn(scene), []);
  effect.destroy();
  assert.equal(scene.children.length, 0);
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

test('the hoard spreads in a round, without a flat side', () => {
  const step = 1e-3;
  for (let degree = 0; degree < 360; degree += 1) {
    const angle = (degree * Math.PI) / 180;
    const [last, here, next] = [-step, 0, step].map((off) => spreadAt(angle + off));
    const [slope, bend] = [(next - last) / (2 * step), (next - 2 * here + last) / step ** 2];
    // A circle of the same size bends by 1, and a wall by 0.
    assert.ok((here ** 2 + 2 * slope ** 2 - here * bend) / (here ** 2 + slope ** 2) ** 1.5 > 0.5, `${degree}°`);
  }
});

test('the balls are racked by the rules, and the black one ends the game, well or badly', () => {
  assert.deepEqual([...RACK].sort((one, two) => one - two), Array.from({ length: 15 }, (_, index) => index + 1));
  assert.equal(RACK[0], 1, 'the 1 is in front');
  assert.equal(RACK[4], 8, 'the 8 is in the middle of the third row');
  assert.notEqual(RACK[10] < 8, RACK[14] < 8, 'a solid and a stripe in the last corners');
  [{ width: 24, height: 16 }, { width: 9, height: 19 }].forEach((span) => {
    const well = playWell(span, 0, 0).map(({ potted }) => potted);
    assert.ok(Math.max(...well) < 3, 'all of them go in, in time');
    assert.equal(well.indexOf(Math.max(...well)), BLACK, 'and the black one is the last');
    const badly = playBadly(span, 0, 0);
    assert.deepEqual(badly.flatMap(({ potted }, index) => (potted < Infinity ? [index] : [])), [BLACK]);
    badly.forEach(({ steps }, index) => {
      if (index === BLACK) return;
      const [left, up] = steps.slice(-6);
      pocketsOf(span).forEach(([x, y]) => assert.ok(Math.hypot(left - x, up - y) > BALL, 'and nothing else is over a pocket'));
    });
  });
});
