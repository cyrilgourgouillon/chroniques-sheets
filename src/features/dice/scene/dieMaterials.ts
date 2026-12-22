import {
  CanvasTexture, MeshPhysicalMaterial, NoColorSpace, SRGBColorSpace, type BufferGeometry,
} from 'three';
import {
  add, scale, unit, type DieFace, type Vector,
} from '../model/dieMesh';
import { createDieGeometry } from './dieGeometry';
import { CELL_SIZE, faceAtlas } from './faceAtlas';
import { SMOKE, type Gem } from '../model/gems';
import { createGemShader, pickGem } from './gems';

/** The resin has no fine detail: it is computed small, then smoothed up to the size of the cell. */
const RESIN_SIZE = 40;
const FLAKES_PER_FACE = 26;

/** Bold lining figures: old-style ones make a 1 look like a bar, and rise or drop on the face. */
const NUMERAL_FONT = '700 100px "Palatino Linotype", Palatino, "Times New Roman", serif';

/** A numeral on a face, placed and sized in die radii. */
export interface FaceMark {
  text: string;
  center: Vector;
  up: Vector;
  size: number;
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D unavailable');
  return context;
}

/** Marbled resin, continuous from one face to the next because it is computed in the solid. */
function paintResin(context: CanvasRenderingContext2D, faces: DieFace[], gem: Gem) {
  const atlas = faceAtlas(faces);
  const shade = createGemShader(gem);
  const sample = createCanvas(RESIN_SIZE, RESIN_SIZE);
  const pixels = sample.createImageData(RESIN_SIZE, RESIN_SIZE);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  faces.forEach((_, index) => {
    for (let row = 0; row < RESIN_SIZE; row += 1) {
      for (let column = 0; column < RESIN_SIZE; column += 1) {
        const color = shade(atlas.point(index, (column + 0.5) / RESIN_SIZE, (row + 0.5) / RESIN_SIZE));
        pixels.data.set([...color, 255], (row * RESIN_SIZE + column) * 4);
      }
    }
    sample.putImageData(pixels, 0, 0);
    context.drawImage(sample.canvas, ...atlas.cell(index), CELL_SIZE, CELL_SIZE);
  });
}

/** Specks of leaf caught in the resin, scattered the same way on every die. */
function paintFlakes(context: CanvasRenderingContext2D, surface: CanvasRenderingContext2D, faces: DieFace[], color: string) {
  const { cell } = faceAtlas(faces);
  faces.forEach((_, index) => {
    const [left, top] = cell(index);
    for (let flake = 0; flake < FLAKES_PER_FACE; flake += 1) {
      const seed = index * 31.7 + flake * 12.9898;
      const random = (salt: number) => Math.abs((Math.sin(seed * salt) * 43758.5453) % 1);
      const shape: [number, number, number, number, number, number, number] = [
        left + random(1.3) * CELL_SIZE, top + random(2.1) * CELL_SIZE, 0.6 + random(3.7) * 1.7, 0.5 + random(4.9), random(5.3) * 3, 0, 7,
      ];
      [[context, color], [surface, '#0040ff']].forEach(([target, fill]) => {
        const canvas = target as CanvasRenderingContext2D;
        canvas.globalAlpha = 0.25 + random(6.1) * 0.55;
        canvas.fillStyle = fill as string;
        canvas.beginPath();
        canvas.ellipse(...shape);
        canvas.fill();
        canvas.globalAlpha = 1;
      });
    }
  });
}

/** Draws `mark` around the origin, 100 units high, and hands the drawing to each layer. */
function paintMark(
  layers: { context: CanvasRenderingContext2D; ink: readonly string[]; rim: string }[],
  {
    text, up, center, size,
  }: FaceMark,
  toPixel: (point: Vector) => [number, number],
) {
  const [x, y] = toPixel(center);
  const [topX, topY] = toPixel(add(center, scale(unit(up), size)));
  const height = Math.hypot(topX - x, topY - y);
  layers.forEach(({ context, ink, rim }) => {
    context.save();
    context.translate(x, y);
    context.rotate(Math.atan2(topX - x, y - topY));
    context.font = NUMERAL_FONT;
    const measured = context.measureText(text);
    const zoom = Math.min((height * 1.12) / 100, (height * 1.45) / measured.width);
    context.scale(zoom, zoom);
    const gradient = context.createLinearGradient(-22, -40, 22, 40);
    ink.forEach((color, index) => gradient.addColorStop(ink.length > 1 ? index / (ink.length - 1) : 0, color));
    context.fillStyle = gradient;
    context.textAlign = 'center';
    context.lineJoin = 'round';
    context.lineWidth = 11;
    context.strokeStyle = rim;
    // Center what is actually drawn, whatever the figures of the font.
    const baseline = (measured.actualBoundingBoxAscent - measured.actualBoundingBoxDescent) / 2;
    context.strokeText(text, 0, baseline);
    context.fillText(text, 0, baseline);
    // A 6 and a 9 need a mark to be told apart.
    if (/^[69]$/.test(text)) {
      const underline = baseline + measured.actualBoundingBoxDescent + 9;
      context.strokeRect(-19, underline, 38, 7);
      context.fillRect(-19, underline, 38, 7);
    }
    context.restore();
  });
}

function createTexture({ canvas }: CanvasRenderingContext2D, colorSpace: typeof SRGBColorSpace | typeof NoColorSpace) {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Glossy resin with metal inlays: `surface` holds roughness in green and metalness in blue. */
function createResinMaterial(faces: DieFace[], marks: FaceMark[][], gem: Gem) {
  const { width, height, pixel } = faceAtlas(faces);
  const color = createCanvas(width, height);
  // Gloss needs less detail than colour.
  const surface = createCanvas(width / 2, height / 2);
  surface.scale(0.5, 0.5);
  surface.fillStyle = 'rgb(0 74 0)';
  surface.fillRect(0, 0, width, height);
  paintResin(color, faces, gem);
  paintFlakes(color, surface, faces, gem.metal[1]);
  marks.forEach((faceMarks, index) => faceMarks.forEach((mark) => paintMark([
    { context: color, ink: gem.metal, rim: `color-mix(in srgb, ${gem.ramp[0]} 82%, transparent)` },
    { context: surface, ink: ['rgb(0 88 120)'], rim: 'rgb(0 74 0)' },
  ], mark, (point) => pixel(index, point))));

  const map = createTexture(color, SRGBColorSpace);
  const surfaceMap = createTexture(surface, NoColorSpace);
  return new MeshPhysicalMaterial({
    map,
    roughnessMap: surfaceMap,
    metalnessMap: surfaceMap,
    roughness: 1,
    metalness: 1,
    // The light that crosses the resin: without it the dice look like painted wood.
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  });
}

/** The polished edges carry the colour of the resin on their vertices, without inlays. */
const createEdgeMaterial = () => new MeshPhysicalMaterial({
  vertexColors: true, roughness: 0.2, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04,
});

export type DieFinish = 'theme' | 'dropped';

/**
 * Shapes and finishes, painted once per theme and kept for the next throws. The
 * result of a die outside the set, such as a d7, is painted on it: `disposable`
 * finishes only last for one throw.
 */
function createCollection(theme: string) {
  const solids = new Map<string, BufferGeometry>();
  const finishes = new Map<string, MeshPhysicalMaterial>();
  const gemFor = (sides: number, finish: DieFinish) => (finish === 'dropped' ? SMOKE : pickGem(sides, theme));
  return {
    theme,
    edges: createEdgeMaterial(),
    getSolid(sides: number, finish: DieFinish, faces: DieFace[]) {
      const id = `${finish}:${sides}`;
      const solid = solids.get(id) ?? createDieGeometry(faces, gemFor(sides, finish));
      solids.set(id, solid);
      return solid;
    },
    getFaces(key: string, sides: number, finish: DieFinish, faces: DieFace[], marks: FaceMark[][]) {
      const id = `${finish}:${key}`;
      const material = finishes.get(id) ?? createResinMaterial(faces, marks, gemFor(sides, finish));
      finishes.set(id, material);
      return material;
    },
    dispose(matches: (key: string) => boolean = () => true) {
      finishes.forEach((material, id) => {
        if (!matches(id)) return;
        material.map?.dispose();
        material.roughnessMap?.dispose();
        material.dispose();
        finishes.delete(id);
      });
    },
  };
}

let collection: ReturnType<typeof createCollection> | undefined;

export function createDieMaterials(host: HTMLElement) {
  const theme = getComputedStyle(host).getPropertyValue('--red').trim();
  if (collection?.theme !== theme) {
    collection?.dispose();
    collection = createCollection(theme);
  }
  const {
    edges, getSolid, getFaces, dispose,
  } = collection;
  return {
    edges, getSolid, getFaces, destroy: () => dispose((id) => id.includes('=')),
  };
}

export type DieMaterials = ReturnType<typeof createDieMaterials>;
