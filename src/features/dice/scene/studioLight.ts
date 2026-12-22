import {
  BackSide, Color, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry, type Texture, type WebGLRenderer,
} from 'three';

/** Softboxes around the table, as [position, width, height, colour, brightness]. */
const PANELS: [[number, number, number], number, number, number, number][] = [
  [[-5, 6, 6], 6, 3.4, 0xfff1dc, 9],
  [[6, 2, 5], 1.6, 7, 0xbfd8ff, 6],
  [[1, -7, 4], 8, 1.4, 0xffc9a0, 3.5],
  [[2, 7, 8], 2.2, 2.2, 0xffffff, 8],
];

/** What the polished dice reflect: a dark studio with a few softboxes, drawn once. */
export function createStudioLight(renderer: WebGLRenderer): Texture {
  const studio = new Scene();
  const room = new Mesh(new SphereGeometry(20, 16, 12), new MeshBasicMaterial({ color: 0x2a2530, side: BackSide }));
  studio.add(room);
  PANELS.forEach(([position, width, height, color, brightness]) => {
    const panel = new Mesh(
      new PlaneGeometry(width, height),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(brightness) }),
    );
    panel.position.set(...position);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  });
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(studio, 0.03);
  generator.dispose();
  studio.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    object.material.dispose();
  });
  return texture;
}
