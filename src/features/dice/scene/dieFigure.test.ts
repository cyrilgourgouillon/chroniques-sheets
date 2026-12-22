import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BufferGeometry, MeshBasicMaterial, Quaternion, Sprite, Vector3,
} from 'three';
import { getDieMesh } from '../model/dieMesh';
import { createDieFigure } from './dieFigure';
import type { DieMaterials } from './dieMaterials';

const paint = new MeshBasicMaterial();
const materials = {
  edges: paint, getFaces: () => paint, getSolid: () => new BufferGeometry(), destroy: () => {},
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
