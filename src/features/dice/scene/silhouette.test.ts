import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BoxGeometry, Group, Mesh, Quaternion, Vector3,
} from 'three';
import { gemOfDie } from '../model/diceSets';
import { getDieMesh } from '../model/dieMesh';
import { RESIN } from '../model/gems';
import { TAU } from './criticalEffect';
import { createDieGeometry } from './dieGeometry';
import { outlineOf, silhouetteOf } from './silhouette';

test('the outline of a box is that of its sides, however it is turned', () => {
  const box = new Group().add(new Mesh(new BoxGeometry(2, 2, 2)));
  const flat = silhouetteOf(box, new Quaternion());
  assert.ok(Math.abs(flat(0) - 1) < 0.001 && Math.abs(flat(TAU / 8) - Math.SQRT2) < 0.01);
  const turned = silhouetteOf(box, new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), TAU / 8), 2);
  assert.ok(Math.abs(turned(TAU / 8) - 2) < 0.01 && Math.abs(turned(0) - 2 * Math.SQRT2) < 0.02);
});

test('a d20 against the light is no disc', () => {
  const die = new Group().add(new Mesh(createDieGeometry(getDieMesh(20, 20).faces, gemOfDie('eclipse', 20, 0), RESIN)));
  const [face] = getDieMesh(20, 20).faces;
  const flat = new Quaternion().setFromUnitVectors(new Vector3(...face.normal), new Vector3(0, 0, 1));
  const reach = silhouetteOf(die, flat);
  const all = outlineOf(reach).map(([x, y]) => Math.hypot(x, y));
  assert.ok(Math.min(...all) / Math.max(...all) < 0.93, `${Math.min(...all)} to ${Math.max(...all)}`);
  // It has six sides, and nothing sticks out.
  const corners = all.slice(0, -1).filter((away, index, { length }) => away > all[(index + length - 1) % length] && away >= all[(index + 1) % length]);
  assert.equal(corners.length, 6);
  const places = (die.children[0] as Mesh).geometry.getAttribute('position');
  for (let index = 0; index < places.count; index += 1) {
    const { x, y } = new Vector3().fromBufferAttribute(places, index).applyQuaternion(flat);
    assert.ok(Math.hypot(x, y) <= reach(Math.atan2(y, x)) + 0.01);
  }
});
