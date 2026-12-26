import {
  Group, Matrix4, Mesh, Quaternion, Vector3, type Sprite,
} from 'three';
import {
  add, cross, dot, getDieMesh, length, mountDieFace, scale, subtract, tetrahedronVertexLabels, type DieFace, type Vector,
} from '../model/dieMesh';
import type { LyingPose } from '../model/throwPhysics';
import { asCorona } from './corona';
import type { DieFinish, DieMaterials } from './dieMaterials';
import type { FaceMark } from './numerals';
import { createWobble } from './wobble';

const VERTICAL = new Vector3(0, 0, 1);
const D20 = 20;

export interface DieResult {
  sides: number;
  value: number;
  dropped: boolean;
  /** One die of a percentile pair. */
  percentile?: 'tens' | 'ones';
  /** The second of two d20 that are not alike. */
  isSecond?: boolean;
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
  const {
    sides, value, percentile, isSecond,
  } = result;
  const kind = { sides, isSecond };
  const { faces, labels, faceIndex } = getDieMesh(sides, value);
  const drawnFace = Math.max(0, faceIndex);
  const { up, normal, center } = faces[drawnFace];
  // A d4 is read from the face it hides.
  const facing = sides === 4 ? scale(normal, -1) : normal;
  const flat = rotationTo(cross(up, facing), up, facing).invert();
  const restingHeight = dot(center, normal);
  const reach = Math.max(...faces.flatMap(({ vertices }) => vertices.map(length)));

  const numbered = markFaces(result, faces, labels, drawnFace);
  const blank = faces.map((): FaceMark[] => []);
  const getFaces = (finish: DieFinish, showNumbers: boolean) => (showNumbers
    ? materials.getFaces(`d${sides}${percentile ?? ''}${labels.length ? '' : `=${value}`}`, kind, finish, faces, numbered)
    : materials.getFaces(`d${sides}-blank`, kind, finish, faces, blank));
  const mesh = new Mesh(materials.getSolid(kind, 'theme', faces), [getFaces('theme', true), materials.edgesOf(kind, 'theme')]);
  const object = new Group().add(mesh);
  const next = new Quaternion();
  const meal = materials.getCaught(kind, faces);
  /** What a die of jelly has swallowed, painted as its edges are. */
  const caught = meal && new Mesh(meal, materials.edges);
  if (caught) mesh.add(caught);
  const farSide = materials.getBack(`d${sides}`, kind, faces);
  const back = farSide && new Mesh(mesh.geometry, [farSide, materials.edges]);
  if (back) {
    // Before the near side, and only its faces: the edges are there already.
    back.geometry = mesh.geometry.clone();
    back.geometry.clearGroups();
    back.geometry.addGroup(0, mesh.geometry.groups[0].count, 0);
    back.renderOrder = -1;
    mesh.add(back);
  }
  const wobble = caught && createWobble();
  const [upright, squeezed] = [new Matrix4(), new Matrix4()];
  /** Another size along each axis of the table, however the die is turned. */
  const squeeze = ({ x, y, z }: { x: number; y: number; z: number }) => {
    mesh.matrixAutoUpdate = x === 1 && y === 1 && z === 1;
    if (mesh.matrixAutoUpdate) return;
    mesh.updateMatrix();
    upright.makeRotationFromQuaternion(object.quaternion);
    mesh.matrix.premultiply(upright).premultiply(squeezed.makeScale(x, y, z)).premultiply(upright.transpose());
  };
  /** The higher the die, the further, wider and fainter its shadow. */
  const { material } = shadow;
  const light = materials.coronaOf(kind);
  let shine = light && asCorona(shadow, light);
  const [cast, shade] = [materials.getCast(kind), material.map];
  if (cast) material.map = cast;
  let isLit = true;
  const castShadow = () => {
    const { x, y, z } = object.position;
    if (shine) {
      shine(object.position, isLit);
      return;
    }
    const height = Math.max(0, z - restingHeight);
    const spread = 1 + height * 0.38;
    const offset = 0.14 + height * 0.2;
    shadow.position.set(x + offset, y - offset, 0);
    shadow.scale.setScalar(2.7 * spread);
    material.opacity = (cast && isLit ? 0.58 : 0.62) / spread ** 2;
  };

  /** Turn the numbering by a symmetry of the solid, invisible once the die is in the air. */
  const landOn = (landingFace = drawnFace) => {
    const mount = mountDieFace(faces[drawnFace], faces[landingFace], sides === 10);
    mesh.quaternion.copy(rotationTo(mount([1, 0, 0]), mount([0, 1, 0]), mount([0, 0, 1])));
  };

  return {
    object,
    /** Its colours, and those of its numerals. */
    gem: materials.gemOf(kind),
    /** Its pose on the table, on the drawn face. */
    flat,
    /** Its size as it tumbles: between the ball it fits in and the one that fits in it. */
    girth: (reach + restingHeight) / 2,
    setFinish(name: DieFinish, showNumbers = true) {
      mesh.material = [getFaces(name, showNumbers), materials.edgesOf(kind, name)];
      mesh.geometry = materials.getSolid(kind, name, faces);
      isLit = name !== 'dropped';
      // It has turned into something else, and so has its light.
      const other = name === 'renewed' ? materials.coronaOf(kind, name) : undefined;
      if (other) shine = asCorona(shadow, other);
      if (caught) caught.visible = isLit;
      if (back) back.visible = isLit;
      if (cast) material.map = isLit ? cast : shade;
    },
    landOn,
    squeeze,
    /** Trembles as it is moved about, when it is made of jelly. Returns whether it still does, at a time in seconds. */
    quiver(seconds: number) {
      if (!wobble) return false;
      const size = wobble.feel(object.position, seconds);
      squeeze(wobble.isStill ? { x: 1, y: 1, z: 1 } : size);
      return !wobble.isStill;
    },
    /** By how much it has to turn, the shortest way, for what lies on top to be read upright. */
    askew() {
      const pose = object.quaternion.clone().multiply(mesh.quaternion);
      const seen = faces.map((face) => ({ face, height: new Vector3(...face.normal).applyQuaternion(pose).z })).reduce((best, other) => (other.height > best.height ? other : best));
      const top = new Vector3(...seen.face.up).applyQuaternion(pose);
      const turn = Math.PI / 2 - Math.atan2(top.y, top.x);
      return Math.atan2(Math.sin(turn), Math.cos(turn));
    },
    /** How it has to lie for one of its numbers to be read, the right way up. */
    poseFor(number: number) {
      const face = faces[Math.max(0, labels.indexOf(String(number)))];
      return rotationTo(cross(face.up, face.normal), face.up, face.normal).invert().multiply(mesh.quaternion.clone().invert());
    },
    /** The numbers of another die, where it has them. */
    takeAfter(other: { numbering: Quaternion }) { mesh.quaternion.copy(other.numbering); },
    numbering: mesh.quaternion,
    /** Thrown again, its numbers turn in the air from the way they were to the way they have to be. Nothing jumps. Gives back the way there, from 0 to 1. */
    renumber(from: Quaternion) {
      const to = mesh.quaternion.clone();
      return (progress: number) => { mesh.quaternion.slerpQuaternions(from, to, progress); };
    },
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
    follow(from: LyingPose, to: LyingPose, progress: number) {
      const interpolate = (axis: 0 | 1 | 2) => from.position[axis] + (to.position[axis] - from.position[axis]) * progress;
      object.position.set(interpolate(0), interpolate(1), interpolate(2));
      object.quaternion.set(from.rotation.x, from.rotation.y, from.rotation.z, from.rotation.w)
        .slerp(next.set(to.rotation.x, to.rotation.y, to.rotation.z, to.rotation.w), progress);
      castShadow();
    },
    /** Wherever a scene wants it, larger than it is when it has to be seen. `shining` is what is left of the light around it. */
    move(position: Vector3, rotation: Quaternion, size: number, shining = 1) {
      object.position.copy(position);
      object.quaternion.copy(rotation);
      object.scale.setScalar(size);
      castShadow();
      shadow.scale.multiplyScalar(size);
      material.opacity *= shining;
    },
    /** Leaves the stage, or comes back on it, with its shadow. */
    show(isShown: boolean) {
      object.visible = isShown;
      Object.assign(shadow, { visible: isShown });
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
    /** Its second thoughts: a hop, and it lands upright on the face it was hiding. Gives back the way there, from 0 to 1. */
    turnOver() {
      const from = object.quaternion.clone();
      const { x, y } = object.position;
      const hidden = faces.find((face) => dot(face.normal, normal) < -0.999) ?? faces[drawnFace];
      const top = new Vector3(...hidden.up).applyQuaternion(mesh.quaternion).applyQuaternion(from);
      // Around this line, half a turn brings the top of the numeral to the top of the screen.
      const angle = (Math.PI / 2 + Math.atan2(top.y, top.x)) / 2;
      const axis = new Vector3(Math.cos(angle), Math.sin(angle), 0);
      return (progress: number) => {
        object.position.set(x, y, restingHeight + Math.sin(Math.PI * progress) * 2.2);
        object.quaternion.copy(from).premultiply(next.setFromAxisAngle(axis, 3 * Math.PI * progress));
        castShadow();
      };
    },
    destroy() {
      object.removeFromParent();
      // The far side has a shape of its own, and the near one that of the set.
      back?.geometry.dispose();
    },
  };
}

export type DieFigure = ReturnType<typeof createDieFigure>;
