import {
  Group, Matrix4, Mesh, Quaternion, Vector3, type Sprite,
} from 'three';
import {
  add, cross, dot, getDieMesh, mountDieFace, scale, subtract, tetrahedronVertexLabels, type DieFace, type Vector,
} from '../model/dieMesh';
import type { DiePose } from '../model/throwPhysics';
import type { DieFinish, DieMaterials } from './dieMaterials';
import type { FaceMark } from './numerals';

const VERTICAL = new Vector3(0, 0, 1);
const D20 = 20;

export interface DieResult {
  sides: number;
  value: number;
  dropped: boolean;
  /** One die of a percentile pair. */
  percentile?: 'tens' | 'ones';
}

function rotationTo(right: Vector, up: Vector, normal: Vector) {
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(
    new Vector3(...right),
    new Vector3(...up),
    new Vector3(...normal),
  ));
}

/** The numerals of each face. A d4 repeats one in each corner, read at the tip. */
function markFaces({ sides, value, percentile }: DieResult, faces: DieFace[], labels: string[], drawnFace: number) {
  return faces.map((face, index): FaceMark[] => {
    if (sides === 4) {
      return tetrahedronVertexLabels(faces, labels, face).map((text, corner) => {
        const arm = scale(subtract(face.vertices[corner], face.center), 0.49);
        return {
          text, center: add(face.center, arm), up: arm, size: face.radius * 0.78,
        };
      });
    }
    // A die outside the set, such as a d7, only shows its result.
    const label = labels[index] ?? (index === drawnFace ? String(value) : '');
    if (!label) return [];
    return [{
      text: percentile === 'tens' ? `${label}0` : label,
      center: face.center,
      up: face.up,
      size: face.radius * (faces.length === 6 || faces.length === 12 ? 1.18 : 1.36),
      isEmblem: sides === D20 && label === String(D20),
    }];
  });
}

/** One die of the scene. Its numbering is mounted so that the drawn value ends on the landing face. */
export function createDieFigure(result: DieResult, materials: DieMaterials, shadow: Sprite) {
  const { sides, value, percentile } = result;
  const { faces, labels, faceIndex } = getDieMesh(sides, value);
  const drawnFace = Math.max(0, faceIndex);
  const { up, normal, center } = faces[drawnFace];
  // A d4 is read from the face it hides.
  const facing = sides === 4 ? scale(normal, -1) : normal;
  const flat = rotationTo(cross(up, facing), up, facing).invert();
  const restingHeight = dot(center, normal);

  const numbered = markFaces(result, faces, labels, drawnFace);
  const blank = faces.map((): FaceMark[] => []);
  const getFaces = (finish: DieFinish, showNumbers: boolean) => (showNumbers
    ? materials.getFaces(`d${sides}${percentile ?? ''}${labels.length ? '' : `=${value}`}`, sides, finish, faces, numbered)
    : materials.getFaces(`d${sides}-blank`, sides, finish, faces, blank));
  const mesh = new Mesh(materials.getSolid(sides, 'theme', faces), [getFaces('theme', true), materials.edges]);
  const object = new Group().add(mesh);
  const next = new Quaternion();
  /** The higher the die, the further, wider and fainter its shadow. */
  const { material } = shadow;
  const castShadow = () => {
    const { x, y, z } = object.position;
    const height = Math.max(0, z - restingHeight);
    const spread = 1 + height * 0.38;
    const offset = 0.14 + height * 0.2;
    shadow.position.set(x + offset, y - offset, 0);
    shadow.scale.setScalar(2.7 * spread);
    material.opacity = 0.62 / spread ** 2;
  };

  /** Turn the numbering by a symmetry of the solid, invisible once the die is in the air. */
  const landOn = (landingFace = drawnFace) => {
    const mount = mountDieFace(faces[drawnFace], faces[landingFace], sides === 10);
    mesh.quaternion.copy(rotationTo(mount([1, 0, 0]), mount([0, 1, 0]), mount([0, 0, 1])));
  };

  return {
    object,
    /** Its pose on the table, on the drawn face. */
    flat,
    /** Its size as it tumbles: between the ball it fits in and the one that fits in it. */
    girth: (1 + restingHeight) / 2,
    setFinish(name: DieFinish, showNumbers = true) {
      mesh.material = [getFaces(name, showNumbers), materials.edges];
      mesh.geometry = materials.getSolid(sides, name, faces);
    },
    landOn,
    /** The result is already drawn: until the throw, another face lies where it would be read. */
    conceal() {
      const others = faces.length - 1;
      landOn((drawnFace + 1 + Math.floor(Math.random() * others)) % faces.length);
    },
    rest(x: number, y: number) {
      object.position.set(x, y, restingHeight);
      object.quaternion.copy(flat);
      castShadow();
    },
    /** Lifted off its place, turned as the hand turns it. */
    carry(lift: number, rotation: Quaternion) {
      object.position.z += lift;
      object.quaternion.copy(rotation);
      castShadow();
    },
    follow(from: DiePose, to: DiePose, progress: number) {
      const interpolate = (axis: 0 | 1 | 2) => from.position[axis] + (to.position[axis] - from.position[axis]) * progress;
      object.position.set(interpolate(0), interpolate(1), interpolate(2));
      object.quaternion.set(from.rotation.x, from.rotation.y, from.rotation.z, from.rotation.w)
        .slerp(next.set(to.rotation.x, to.rotation.y, to.rotation.z, to.rotation.w), progress);
      castShadow();
    },
    /** Plays with a die at rest, on top of its pose. Turning keeps the same face up. */
    perform({
      x = 0, y = 0, lift = 0, turn = 0,
    }: { x?: number; y?: number; lift?: number; turn?: number }) {
      object.position.x += x;
      object.position.y += y;
      object.position.z += lift;
      object.quaternion.premultiply(next.setFromAxisAngle(VERTICAL, turn));
      castShadow();
    },
    destroy() {
      object.removeFromParent();
    },
  };
}

export type DieFigure = ReturnType<typeof createDieFigure>;
