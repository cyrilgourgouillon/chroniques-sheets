import assert from 'node:assert/strict';
import test from 'node:test';
import { dot, getDieMesh } from './dieMesh';

test('models a d10 with ten numbered kites and a zero face for ten', () => {
  const { faces, labels, faceIndex } = getDieMesh(10, 10);
  assert.equal(faces.length, 10);
  assert.ok(faces.every((face) => face.vertices.length === 4));
  assert.equal(labels[faceIndex], '0');

  faces.forEach((face, index) => {
    const opposite = faces.findIndex(({ normal }) => dot(normal, face.normal) < -0.999999);
    assert.equal(Number(labels[index]) + Number(labels[opposite]), 9);
  });
});
