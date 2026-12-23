import {
  CanvasTexture, MeshPhysicalMaterial, NoColorSpace, SRGBColorSpace, type BufferGeometry,
} from 'three';
import type { DieFace } from '../model/dieMesh';
import { createDieGeometry } from './dieGeometry';
import { CELL_SIZE, faceAtlas } from './faceAtlas';
import {
  paintLines, paintPanes, paintPixels, squareSize,
} from './facePainters';
import { paintMark, type FaceMark } from './numerals';
import { surfaceColor, type Paintings } from './paint';
import { diceSetNamed, type DiceSetId } from '../model/diceSets';
import {
  RESIN, SMOKE, type Gem, type Matter,
} from '../model/gems';
import { paintCodeRain } from './codeRain';
import { EMBLEMS, type Emblem } from './emblems';
import { createGemShader, pickGem } from './gems';

/** Resin has no fine detail: it is computed small, then smoothed up to the size of the cell. */
const SAMPLE_SIZE = 40;
/** Cracks and growth lines are thinner. */
const FINE_SAMPLE_SIZE = 76;
const FINE_GRAINS: readonly Matter['grain'][] = ['cracks', 'rings', 'brushed', 'polished', 'halves'];
/** What is drawn face by face, over the matter. */
const FACE_PAINTERS: Partial<Record<Matter['grain'], (paintings: Paintings, faces: DieFace[], gem: Gem, shade: ReturnType<typeof createGemShader>) => void>> = {
  code: ({ color }, faces, _, shade) => paintCodeRain(color, faces, shade), panes: paintPanes, pixels: paintPixels, paper: paintLines,
};
/** The colour of a face, from 0 to 255, from which dark numerals read better than bright ones. */
const PALE = 150;

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D unavailable');
  return context;
}

/** The matter, continuous from one face to the next because it is computed in the solid. */
function paintMatter(context: CanvasRenderingContext2D, faces: DieFace[], shade: ReturnType<typeof createGemShader>, grain: Matter['grain']) {
  const atlas = faceAtlas(faces);
  const size = FINE_GRAINS.includes(grain) ? FINE_SAMPLE_SIZE : SAMPLE_SIZE;
  const sample = createCanvas(size, size);
  const pixels = sample.createImageData(size, size);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  faces.forEach((_, index) => {
    for (let row = 0; row < size; row += 1) {
      for (let column = 0; column < size; column += 1) {
        const color = shade(atlas.point(index, (column + 0.5) / size, (row + 0.5) / size));
        pixels.data.set([...color, 255], (row * size + column) * 4);
      }
    }
    sample.putImageData(pixels, 0, 0);
    context.drawImage(sample.canvas, ...atlas.cell(index), CELL_SIZE, CELL_SIZE);
  });
}

/** Specks caught in the matter, scattered the same way on every die. */
function paintFlakes(context: CanvasRenderingContext2D, surface: CanvasRenderingContext2D, faces: DieFace[], { count, size, color }: Required<Matter['flakes']>) {
  const { cell } = faceAtlas(faces);
  faces.forEach((_, index) => {
    const [left, top] = cell(index);
    for (let flake = 0; flake < count; flake += 1) {
      const seed = index * 31.7 + flake * 12.9898;
      const random = (salt: number) => Math.abs((Math.sin(seed * salt) * 43758.5453) % 1);
      const shape: [number, number, number, number, number, number, number] = [
        left + random(1.3) * CELL_SIZE, top + random(2.1) * CELL_SIZE, (0.6 + random(3.7) * 1.7) * size, (0.5 + random(4.9)) * size, random(5.3) * 3, 0, 7,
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

function createTexture({ canvas }: CanvasRenderingContext2D, colorSpace: typeof SRGBColorSpace | typeof NoColorSpace) {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** The faces with their inlays: `surface` holds roughness in green and metalness in blue. */
function createFaceMaterial(faces: DieFace[], marks: FaceMark[][], emblem: Emblem, gem: Gem, matter: Matter) {
  const { width, height, pixel } = faceAtlas(faces);
  const color = createCanvas(width, height);
  // Gloss needs less detail than colour.
  const surface = createCanvas(width / 2, height / 2);
  surface.scale(0.5, 0.5);
  surface.fillStyle = surfaceColor(matter.roughness, matter.metalness);
  surface.fillRect(0, 0, width, height);
  const shade = createGemShader(gem, matter);
  paintMatter(color, faces, shade, matter.grain);
  FACE_PAINTERS[matter.grain]?.({ color, surface }, faces, gem, shade);
  paintFlakes(color, surface, faces, { color: gem.metal[1], ...matter.flakes });
  marks.forEach((faceMarks, index) => faceMarks.forEach((mark) => paintMark({ color, surface }, mark, (point) => pixel(index, point), {
    gem, matter, emblem, isOnPale: shade(mark.center)[1] > PALE, squareSize: squareSize(faces), isInCorner: faceMarks.length > 1,
  })));

  const map = createTexture(color, SRGBColorSpace);
  const surfaceMap = createTexture(surface, NoColorSpace);
  return new MeshPhysicalMaterial({
    map,
    roughnessMap: surfaceMap,
    metalnessMap: surfaceMap,
    roughness: 1,
    metalness: 1,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: matter.glow,
    clearcoat: matter.gloss,
    clearcoatRoughness: 0.06,
    iridescence: matter.iridescence ?? 0,
    iridescenceIOR: 1.7,
    iridescenceThicknessRange: [180, 420],
  });
}

/** A thin edge of pure metal would mostly reflect the dark of the room. */
const EDGE_METAL = 0.45;

/** The polished edges carry the colour of the matter on their vertices, without inlays. */
const createEdgeMaterial = ({ roughness, metalness, gloss }: Matter) => new MeshPhysicalMaterial({
  vertexColors: true, roughness: roughness * 0.7, metalness: metalness * EDGE_METAL, clearcoat: gloss, clearcoatRoughness: 0.04,
});

export type DieFinish = 'theme' | 'dropped';

/**
 * Shapes and finishes, painted once per theme and set, and kept for the next throws. The
 * result of a die outside the set, such as a d7, is painted on it: `disposable`
 * finishes only last for one throw.
 */
export function createCollection(theme: string, set: DiceSetId) {
  const solids = new Map<string, BufferGeometry>();
  const finishes = new Map<string, MeshPhysicalMaterial>();
  const { matter } = diceSetNamed(set);
  const lookOf = (sides: number, finish: DieFinish) => (finish === 'dropped' ? [SMOKE, RESIN] as const : [pickGem(set, sides, theme), matter] as const);
  return {
    theme,
    set,
    edges: createEdgeMaterial(matter),
    getSolid(sides: number, finish: DieFinish, faces: DieFace[]) {
      const id = `${finish}:${sides}`;
      const solid = solids.get(id) ?? createDieGeometry(faces, ...lookOf(sides, finish));
      solids.set(id, solid);
      return solid;
    },
    getFaces(key: string, sides: number, finish: DieFinish, faces: DieFace[], marks: FaceMark[][]) {
      const id = `${finish}:${key}`;
      const material = finishes.get(id) ?? createFaceMaterial(faces, marks, EMBLEMS[set], ...lookOf(sides, finish));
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

export function createDieMaterials(host: HTMLElement, set: DiceSetId) {
  const theme = getComputedStyle(host).getPropertyValue('--red').trim();
  if (collection?.theme !== theme || collection.set !== set) {
    collection?.dispose();
    collection = createCollection(theme, set);
  }
  const {
    edges, getSolid, getFaces, dispose,
  } = collection;
  return {
    edges, getSolid, getFaces, destroy: () => dispose((id) => id.includes('=')),
  };
}

export type DieMaterials = ReturnType<typeof createDieMaterials>;
