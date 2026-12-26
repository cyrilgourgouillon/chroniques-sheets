import assert from 'node:assert/strict';
import test from 'node:test';
import {
  dot, getDieMesh, length, mountDieFace, percentileDigits, subtract, tetrahedronVertexLabels,
} from './dieMesh';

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

test('numbered solids keep their face layout for every roll and pair opposite faces', () => {
  for (const sides of [6, 8, 10, 12, 20]) {
    const { faces, labels } = getDieMesh(sides, 1);
    const first = sides === 10 ? 0 : 1;
    const pairSum = sides === 10 ? 9 : sides + 1;
    assert.deepEqual(labels.map(Number).sort((a, b) => a - b), Array.from({ length: sides }, (_, index) => first + index));
    faces.forEach((face, index) => {
      const opposite = faces.findIndex(({ normal }) => dot(normal, face.normal) < -0.999999);
      assert.equal(Number(labels[index]) + Number(labels[opposite]), pairSum, `d${sides}`);
      const value = Number(labels[index]) || 10;
      const mesh = getDieMesh(sides, value);
      assert.deepEqual(mesh.labels, labels, `d${sides} roll ${value}`);
      assert.equal(mesh.faceIndex, index);
    });
  }
});

test('the d20 is the largest of the box, and the d12 comes right after it', () => {
  /** What is seen of a solid that is turned any way, on average: a quarter of its surface. */
  const seen = (sides: number) => getDieMesh(sides, 1).faces.reduce((sum, { vertices, radius }) => sum + vertices.reduce((edges, vertex, index) => edges + length(subtract(vertices[(index + 1) % vertices.length], vertex)), 0) * (radius / 2), 0) / 4;
  const [largest, second] = [4, 6, 8, 10, 12, 20].sort((a, b) => seen(b) - seen(a));
  assert.deepEqual([largest, second], [20, 12]);
  assert.ok(seen(12) / seen(20) > 0.85, 'it is no small die either');
});

test('the three faces meeting at a top-read d4 tip all show the same result there', () => {
  const { faces, labels } = getDieMesh(4, 1);
  for (const [index, bottom] of faces.entries()) {
    const sideFaces = faces.filter((face) => face !== bottom);
    const [tip] = sideFaces[0].vertices.filter((vertex) => !bottom.vertices.includes(vertex));
    for (const face of sideFaces) {
      const marks = tetrahedronVertexLabels(faces, labels, face);
      assert.equal(marks[face.vertices.indexOf(tip)], String(index + 1));
    }
  }
});

test('orienting a numbered face to the result keeps all vertices on the physics mesh', () => {
  for (const sides of [4, 6, 8, 10, 12, 20]) {
    const { faces } = getDieMesh(sides, 1);
    const vertices = [...new Set(faces.flatMap((face) => face.vertices))];
    for (const from of faces) {
      for (const to of faces) {
        const mount = mountDieFace(from, to, sides === 10);
        assert.ok(dot(mount(from.normal), to.normal) > 0.999999, `d${sides}`);
        assert.ok(vertices.every((vertex) => (
          vertices.some((candidate) => length(subtract(mount(vertex), candidate)) < 1e-6)
        )), `d${sides}`);
      }
    }
  }
});

test('the percentile pair reads 00 and 0 as 100 and preserves the other results', () => {
  assert.deepEqual(percentileDigits(1), [0, 1]);
  assert.deepEqual(percentileDigits(70), [7, 0]);
  assert.deepEqual(percentileDigits(99), [9, 9]);
  assert.deepEqual(percentileDigits(100), [0, 0]);
});
