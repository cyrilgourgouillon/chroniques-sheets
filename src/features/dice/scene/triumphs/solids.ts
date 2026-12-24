import {
  Color, InstancedMesh, MeshStandardMaterial, Object3D, type BufferGeometry, type Material, type MeshStandardMaterialParameters,
} from 'three';
import { tinted } from '../tinted';
import type { Span, Theatre } from './theatre';

/** What solid things are made of: they take the light of the studio, as the dice do. */
export const matterOf = ({ reflections }: Pick<Theatre, 'reflections'>, look: MeshStandardMaterialParameters) => tinted(new MeshStandardMaterial({ envMap: reflections, ...look }));

interface Solid {
  geometry: BufferGeometry;
  matter: Material;
  colors?: readonly number[];
  order?: number;
  isWide?: boolean;
}

/** Puts a piece where it belongs at a time. False as long as it cannot be seen. */
type Placing = (piece: Object3D, seconds: number, span: Span) => boolean;

/** Many solid pieces of one kind, which the graphics card draws at once. */
export function addSolids({ put }: Pick<Theatre, 'put'>, count: number, {
  geometry, matter, colors, order = 2, isWide,
}: Solid, placingOf: (index: number) => Placing) {
  const mesh = new InstancedMesh(geometry, matter, count);
  mesh.frustumCulled = false;
  if (colors) {
    const tint = new Color();
    for (let index = 0; index < count; index += 1) mesh.setColorAt(index, tint.set(colors[index % colors.length]));
  }
  const piece = new Object3D();
  const placings = Array.from({ length: count }, (_, index) => placingOf(index));
  return put(mesh, { order, isWide, z: 0 }, [geometry, matter, mesh], (seconds, span) => {
    placings.forEach((place, index) => {
      if (!place(piece, seconds, span)) piece.scale.setScalar(0.0001);
      piece.updateMatrix();
      mesh.setMatrixAt(index, piece.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
}
