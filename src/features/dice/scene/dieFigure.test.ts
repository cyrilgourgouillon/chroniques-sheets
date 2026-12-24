import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BufferGeometry, MeshBasicMaterial, Quaternion, Sprite, Vector3,
} from 'three';
import { getDieMesh } from '../model/dieMesh';
import { SMOKE } from '../model/gems';
import { createDieFigure } from './dieFigure';
import type { DieMaterials } from './dieMaterials';

const paint = new MeshBasicMaterial();
const materials = {
  edges: paint, edgesOf: () => paint, coronaOf: () => undefined, getFaces: () => paint, getSolid: () => new BufferGeometry(), getCaught: () => undefined, getCast: () => undefined, getBack: () => undefined, gemOf: () => SMOKE, destroy: () => {},
} as unknown as DieMaterials;

/** How far the drawn face is from where it is read: 1 when it gives the result, a d4 being read from below. */
function readability(sides: number, value: number, play: (figure: ReturnType<typeof createDieFigure>) => void) {
  const figure = createDieFigure({ sides, value, dropped: false }, materials, new Sprite());
  play(figure);
  const { faces, faceIndex } = getDieMesh(sides, value);
  const turned = new Quaternion().multiplyQuaternions(figure.object.quaternion, figure.object.children[0].quaternion);
  return new Vector3(...faces[faceIndex].normal).applyQuaternion(turned).z * (sides === 4 ? -1 : 1);
}

[4, 6, 8, 10, 12, 20].forEach((sides) => test(`a d${sides} waiting to be thrown never shows its result`, () => {
  for (let value = 1; value <= sides; value += 1) {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      assert.ok(readability(sides, value, (figure) => { figure.conceal(); figure.rest(0, 0); }) < 0.99);
    }
    // Without a simulated fall, as with reduced motion, the result is back on its face.
    assert.ok(readability(sides, value, (figure) => { figure.conceal(); figure.landOn(); figure.rest(0, 0); }) > 0.999);
  }
}));

test('a d20 knows how to turn for its number to be read upright, whichever way it has fallen', () => {
  for (const value of [1, 20, 7]) {
    for (let fall = 0; fall < 12; fall += 1) {
      const figure = createDieFigure({ sides: 20, value, dropped: false }, materials, new Sprite());
      // Any face may have taken the number to the top, and the die may lie any way round.
      figure.landOn(fall);
      const { faces } = getDieMesh(20, value);
      figure.object.quaternion.setFromUnitVectors(new Vector3(...faces[fall].normal), new Vector3(0, 0, 1)).premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), fall * 1.3));
      figure.perform({ turn: figure.askew() });
      const top = new Vector3(...faces[getDieMesh(20, value).faceIndex].up).applyQuaternion(figure.object.quaternion.clone().multiply(figure.numbering));
      assert.ok(top.y > 0.999, `${value}, fall ${fall}: ${top.toArray().map((place) => place.toFixed(2))}`);
      assert.ok(Math.abs(figure.askew()) < 1e-6);
    }
  }
});

test('a d20 can be laid on any of its numbers, wherever they have gone', () => {
  for (const wanted of [1, 13, 20]) {
    for (let fall = 0; fall < 20; fall += 1) {
      const figure = createDieFigure({ sides: 20, value: 7, dropped: false }, materials, new Sprite());
      figure.landOn(fall);
      const { faces, faceIndex } = getDieMesh(20, wanted);
      const pose = figure.poseFor(wanted).multiply(figure.numbering);
      const [seen, top] = [faces[faceIndex].normal, faces[faceIndex].up].map((side) => new Vector3(...side).applyQuaternion(pose));
      assert.ok(seen.z > 0.999 && top.y > 0.999, `${wanted}, fall ${fall}`);
    }
  }
});
