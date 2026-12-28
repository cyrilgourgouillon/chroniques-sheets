import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { diceSetNamed } from '../model/diceSets';
import { getDieMesh } from '../model/dieMesh';
import { createCollection } from './dieMaterials';
import { faceAtlas } from './faceAtlas';
import { createGemShader, NO_DYE, pickGem } from './gems';

interface Painting { width: number; height: number; picture?: ImageData }
interface Copy { source: Painting; place: readonly number[] }

const { document } = globalThis;
let copies: Copy[] = [];

/** The slowest of browsers: a copy only keeps where it comes from, and finds there what was painted last. */
const createCanvas = () => {
  const canvas: Painting & { getContext?: () => unknown } = { width: 0, height: 0 };
  const known: Record<string, unknown> = {
    canvas,
    createImageData: (width: number, height: number) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
    putImageData: ({ width, height, data }: ImageData) => { canvas.picture = { width, height, data: data.slice() } as ImageData; },
    drawImage: (source: Painting, ...place: [number, number]) => { copies.push({ source, place }); },
  };
  const context = new Proxy(known, { get: (target, key) => target[String(key)] ?? (() => {}), set: () => true });
  canvas.getContext = () => context;
  return canvas;
};
before(() => Object.assign(globalThis, { document: { createElement: createCanvas } }));
after(() => Object.assign(globalThis, { document }));

/** The colour in the middle of a picture. */
const heartOf = ({ width, height, data }: ImageData) => {
  const place = (Math.floor(height / 2) * width + Math.floor(width / 2)) * 4;
  return [...data.slice(place, place + 3)];
};

// The two halves of fate are where a face with the matter of another shows the most.
test('each face keeps its own matter, even where a canvas is copied late', () => {
  for (const sides of [4, 6, 8, 10, 12, 20]) {
    copies = [];
    const { faces } = getDieMesh(sides, 1);
    createCollection(NO_DYE, 'fate').getFaces('blank', { sides }, 'theme', faces, faces.map(() => []));
    assert.equal(copies.length, faces.length);
    const atlas = faceAtlas(faces);
    const shade = createGemShader(pickGem('fate', sides, NO_DYE), diceSetNamed('fate').matter);
    copies.forEach(({ source, place }, index) => {
      const picture = source.picture!;
      const middle = (Math.floor(picture.width / 2) + 0.5) / picture.width;
      assert.deepEqual(place.slice(0, 2), atlas.cell(index));
      assert.deepEqual(heartOf(picture), [...new Uint8ClampedArray(shade(atlas.point(index, middle, middle)))], `d${sides}, face ${index}`);
    });
  }
});
