import {
  BackSide, CanvasTexture, MeshPhysicalMaterial, NoColorSpace, SRGBColorSpace, type BufferGeometry,
} from 'three';
import { dot, type DieFace } from '../model/dieMesh';
import { castOf } from './cast';
import { createCaught } from './caught';
import { deepen } from './depths';
import { createDieGeometry } from './dieGeometry';
import { CELL_SIZE, faceAtlas } from './faceAtlas';
import {
  mendFaces, paintCarving, paintIllumination, paintLines, paintPanes, paintPixels, paintSeams, paintSky, squareSize,
} from './facePainters';
import { paintMark, type FaceMark } from './numerals';
import { surfaceColor, type Paintings } from './paint';
import { diceSetNamed, hasOneColor, type DiceSetId } from '../model/diceSets';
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
const FACE_PAINTERS: Partial<Record<Matter['grain'], (paintings: Paintings, faces: DieFace[], gem: Gem, shade: ReturnType<typeof createGemShader>, matter: Matter) => void>> = {
  code: ({ color }, faces, _, shade) => paintCodeRain(color, faces, shade), panes: paintPanes, pixels: paintPixels, paper: paintLines, sky: paintSky, illuminated: paintIllumination, carved: paintCarving,
};
/** What is done last, once the numerals are there. */
const FINISHERS: Partial<Record<Matter['grain'], (paintings: Paintings, faces: DieFace[], gem: Gem, marks: FaceMark[][]) => void>> = {
  mended(paintings, faces, gem, marks) {
    mendFaces(paintings, faces);
    paintSeams(paintings, faces, gem, marks);
  },
};
/** The colour of a face, from 0 to 255, from which dark numerals read better than bright ones. */
const PALE = 150;

function createCanvas(width: number, height: number, settings?: CanvasRenderingContext2DSettings) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', settings);
  if (!context) throw new Error('Canvas 2D unavailable');
  return context;
}

/**
 * The matter, continuous from one face to the next because it is computed in the solid. Each face has a sample of its
 * own, never painted again and kept off the graphics card: a browser may copy a canvas late, and a shared one would
 * then lend a face the matter of another.
 */
function paintMatter(context: CanvasRenderingContext2D, faces: DieFace[], shade: ReturnType<typeof createGemShader>, { grain, clarity = 0 }: Matter) {
  const atlas = faceAtlas(faces);
  const size = FINE_GRAINS.includes(grain) ? FINE_SAMPLE_SIZE : SAMPLE_SIZE;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  faces.forEach((_, index) => {
    const sample = createCanvas(size, size, { willReadFrequently: true });
    const pixels = sample.createImageData(size, size);
    for (let row = 0; row < size; row += 1) {
      for (let column = 0; column < size; column += 1) {
        const color = shade(atlas.point(index, (column + 0.5) / size, (row + 0.5) / size));
        pixels.data.set([...color, 255 * (1 - clarity)], (row * size + column) * 4);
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
  const relief = matter.relief === undefined ? undefined : createCanvas(width, height);
  if (relief) {
    relief.fillStyle = '#808080';
    relief.fillRect(0, 0, width, height);
  }
  const paintings: Paintings = { color, surface, relief };
  const shade = createGemShader(gem, matter);
  paintMatter(color, faces, shade, matter);
  FACE_PAINTERS[matter.grain]?.(paintings, faces, gem, shade, matter);
  paintFlakes(color, surface, faces, { color: gem.metal[1], ...matter.flakes });
  marks.forEach((faceMarks, index) => faceMarks.forEach((mark) => paintMark({ color, surface }, mark, (point) => pixel(index, point), {
    gem, matter, emblem, isOnPale: shade(mark.center)[1] > PALE, squareSize: squareSize(faces), isInCorner: faceMarks.length > 1,
  })));
  FINISHERS[matter.grain]?.(paintings, faces, gem, marks);

  const map = createTexture(color, SRGBColorSpace);
  const surfaceMap = createTexture(surface, NoColorSpace);
  const material = new MeshPhysicalMaterial({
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
    specularIntensity: matter.specular ?? 1,
    iridescence: matter.iridescence ?? 0,
    iridescenceIOR: 1.7,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 420,
    transparent: matter.clarity !== undefined,
    bumpMap: relief ? createTexture(relief, NoColorSpace) : null,
    bumpScale: matter.relief ?? 1,
  });
  return deepen(material, gem, matter);
}

/** A thin edge of pure metal would mostly reflect the dark of the room. */
const EDGE_METAL = 0.45;

/** The polished edges carry the colour of the matter on their vertices, without inlays. Some of them are not to be seen. */
function createEdgeMaterial(matter: Matter, gem?: Gem) {
  const {
    roughness, metalness, gloss, specular = 1, clarity = 0, hasSoftEdges = false,
  } = matter;
  const isHidden = gem !== undefined;
  // A sharp edge draws a line of light around each face.
  const isSoft = isHidden || hasSoftEdges;
  const material = new MeshPhysicalMaterial({
    vertexColors: true,
    roughness: isSoft ? Math.min(1, Math.max(0.22, roughness * 2.4)) : roughness * 0.7,
    metalness: metalness * EDGE_METAL,
    specularIntensity: isSoft ? Math.min(0.4, specular) : specular,
    clearcoat: isSoft ? Math.min(0.12, gloss) : gloss,
    clearcoatRoughness: isSoft ? 0.3 : 0.04,
    transparent: isHidden && clarity > 0,
    opacity: isHidden ? 1 - clarity : 1,
  });
  return isHidden ? deepen(material, gem, matter, true) : material;
}

export type DieFinish = 'theme' | 'dropped' | 'renewed';
/** A die, and whether it is the second of two that are not alike. */
interface Kind { sides: number; isSecond?: boolean }

/**
 * Shapes and finishes, painted once per theme and set, and kept for the next throws. The
 * result of a die outside the set, such as a d7, is painted on it: `disposable`
 * finishes only last for one throw.
 */
export function createCollection(theme: string, set: DiceSetId) {
  const solids = new Map<string, BufferGeometry>();
  const finishes = new Map<string, MeshPhysicalMaterial>();
  const meals = new Map<number, BufferGeometry>();
  const { matter, dropped, renewed } = diceSetNamed(set);
  const lookOf = ({ sides, isSecond }: Kind, finish: DieFinish) => {
    const own = pickGem(set, sides, theme, isSecond);
    if (finish === 'renewed' && renewed) return renewed(own);
    if (finish !== 'dropped') return [own, matter] as const;
    return dropped ? [dropped, matter] as const : [SMOKE, RESIN] as const;
  };
  const edges = createEdgeMaterial(matter);
  const hidden = new Map<string, MeshPhysicalMaterial>();
  return {
    theme,
    set,
    edges,
    /** Those of a die that is all of one piece have what it has inside. */
    edgesOf(kind: Kind, finish: DieFinish) {
      if (!matter.isSeamless || finish === 'dropped') return edges;
      const id = `${finish}-${kind.sides}${kind.isSecond ? '-second' : ''}`;
      const own = hidden.get(id) ?? createEdgeMaterial(matter, lookOf(kind, finish)[0]);
      hidden.set(id, own);
      return own;
    },
    /** Its colours, for what comes out of it. */
    gemOf: (kind: Kind) => lookOf(kind, 'theme')[0],
    /** The light around a die of this set, for those that have one. */
    coronaOf: (kind: Kind, finish: DieFinish = 'theme') => lookOf(kind, finish)[0].corona,
    getSolid(kind: Kind, finish: DieFinish, faces: DieFace[]) {
      const id = `${finish}:${kind.sides}:${kind.isSecond ? 'second' : ''}`;
      const solid = solids.get(id) ?? createDieGeometry(faces, ...lookOf(kind, finish));
      solids.set(id, solid);
      return solid;
    },
    /** The light that goes through a die. */
    getCast(kind: Kind) {
      const { cast } = lookOf(kind, 'theme')[0];
      return cast && castOf(cast);
    },
    /** The far side of a hollow die, as it is seen from inside. */
    getBack(key: string, kind: Kind, faces: DieFace[]) {
      if (!matter.isHollow) return undefined;
      const id = `theme:${kind.isSecond ? 'second' : ''}:${key}-back`;
      const back = finishes.get(id) ?? Object.assign(createFaceMaterial(faces, faces.map(() => []), EMBLEMS[set], ...lookOf(kind, 'theme')), { side: BackSide, depthWrite: false });
      finishes.set(id, back);
      return back;
    },
    /** What a die of jelly has swallowed. */
    getCaught({ sides }: Kind, faces: DieFace[]) {
      if (!matter.isJelly) return undefined;
      const [{ center, normal }] = faces;
      const caught = meals.get(sides) ?? createCaught(sides, dot(center, normal), pickGem(set, sides, theme).stain?.[0]);
      meals.set(sides, caught);
      return caught;
    },
    getFaces(key: string, kind: Kind, finish: DieFinish, faces: DieFace[], marks: FaceMark[][]) {
      // Discarded, the two are alike.
      const id = `${finish}:${finish === 'theme' && kind.isSecond ? 'second' : ''}:${key}`;
      const material = finishes.get(id) ?? createFaceMaterial(faces, marks, EMBLEMS[set], ...lookOf(kind, finish));
      finishes.set(id, material);
      return material;
    },
    /** Those that only last for one throw, or all there is once another set takes their place. */
    dispose(matches?: (key: string) => boolean) {
      if (!matches) {
        // The shapes only: the next set draws its edges with the same shader, which would leave with the last material.
        [...solids.values(), ...meals.values()].forEach((shape) => shape.dispose());
        [solids, meals].forEach((shapes) => shapes.clear());
      }
      finishes.forEach((material, id) => {
        if (matches && !matches(id)) return;
        material.map?.dispose();
        material.roughnessMap?.dispose();
        material.bumpMap?.dispose();
        material.dispose();
        finishes.delete(id);
      });
    },
  };
}

let collection: ReturnType<typeof createCollection> | undefined;

/** What the d20 is dyed with, or all of a set that has a single colour: see `themes.css`. A page that does not tell them apart gives the same to both. */
export function readDye(host: HTMLElement, set: DiceSetId) {
  const styles = getComputedStyle(host);
  return ((hasOneColor(set) && styles.getPropertyValue('--dice-tint').trim()) || styles.getPropertyValue('--dice-dye')).trim();
}

export function createDieMaterials(host: HTMLElement, set: DiceSetId) {
  const theme = readDye(host, set);
  if (collection?.theme !== theme || collection.set !== set) {
    collection?.dispose();
    collection = createCollection(theme, set);
  }
  const {
    edges, edgesOf, gemOf, coronaOf, getCast, getSolid, getBack, getCaught, getFaces, dispose,
  } = collection;
  return {
    edges, edgesOf, gemOf, coronaOf, getCast, getSolid, getBack, getCaught, getFaces, destroy: () => dispose((id) => id.includes('=')),
  };
}

/** Those of another set, for dice that only come on stage for a moment. */
export function createGuestMaterials(host: HTMLElement, set: DiceSetId): DieMaterials {
  const guests = createCollection(readDye(host, set), set);
  return { ...guests, destroy: () => guests.dispose() };
}

export type DieMaterials = ReturnType<typeof createDieMaterials>;
