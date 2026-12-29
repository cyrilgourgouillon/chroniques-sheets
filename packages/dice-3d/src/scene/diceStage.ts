import {
  DirectionalLight, MathUtils, NeutralToneMapping, PerspectiveCamera, Scene, WebGLRenderer, type Texture, type Vector3,
} from 'three';
import { pause } from '@chroniques/common';
import { CLOCK } from './depths';
import { createStudioLight } from './studioLight';

/** Camera height relative to the table: far enough to keep the numerals near the edges readable. */
export const CAMERA_HEIGHT = 1.7;
/** How often one asks the graphics card whether it is done, and for how long at most. */
const FENCE_CHECK_MS = 12;
const LONGEST_WAIT_MS = 1200;

let sharedRenderer: WebGLRenderer | undefined;
let sharedReflections: Texture | undefined;

/** Browsers limit live WebGL contexts, so every throw draws with the same renderer. */
function getRenderer() {
  if (sharedRenderer?.getContext().isContextLost()) {
    sharedRenderer.dispose();
    sharedRenderer = undefined;
    sharedReflections = undefined;
  }
  if (!sharedRenderer) {
    sharedRenderer = new WebGLRenderer({ alpha: true, antialias: true });
    sharedRenderer.toneMapping = NeutralToneMapping;
    sharedRenderer.toneMappingExposure = 1.05;
    sharedRenderer.domElement.setAttribute('aria-hidden', 'true');
    // Reading the errors of a shader waits for the end of its compilation.
    sharedRenderer.debug.checkShaderErrors = import.meta.env.DEV;
  }
  return sharedRenderer;
}

/**
 * A lit table seen from above. Distances are in die radii, with the origin at the
 * center of the screen and Z pointing up from the table.
 */
export function createDiceStage(host: HTMLElement) {
  const renderer = getRenderer();
  const canvas = renderer.domElement;
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  /** The size of the host in pixels, as it was last measured. */
  const view = { width: 0, height: 0 };
  sharedReflections ??= createStudioLight(renderer);
  scene.environment = sharedReflections;
  scene.environmentIntensity = 0.75;
  const light = new DirectionalLight(0xfff3e0, 1.6);
  light.position.set(-0.55, 0.75, 1.3);
  scene.add(light);
  /**
   * Draws all that shows once, out of sight. A browser may wait for that to send the pictures and to finish the shaders,
   * compiled or not: Safari does.
   */
  const rehearse = () => {
    camera.position.z = CAMERA_HEIGHT * 4;
    camera.updateProjectionMatrix();
    renderer.setSize(1, 1);
    renderer.render(scene, camera);
  };

  return {
    scene,
    canvas,
    show() {
      delete canvas.dataset.criticalEffect;
      host.appendChild(canvas);
    },
    /** Fit the table to the host. `unit` is the size of one die radius in pixels. */
    resize(unit: number) {
      const { clientWidth, clientHeight } = host;
      const width = clientWidth / unit;
      const height = clientHeight / unit;
      // A new row of dice changes the camera zoom. Resizing an unchanged canvas would clear it.
      const ratio = Math.min(window.devicePixelRatio, 2);
      if (renderer.getPixelRatio() !== ratio || view.width !== clientWidth || view.height !== clientHeight) {
        renderer.setPixelRatio(ratio);
        renderer.setSize(clientWidth, clientHeight);
      }
      camera.position.z = Math.max(width, height) * CAMERA_HEIGHT;
      camera.fov = 2 * MathUtils.radToDeg(Math.atan(height / 2 / camera.position.z));
      camera.aspect = width / height;
      camera.far = camera.position.z + 1;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      Object.assign(view, { width: clientWidth, height: clientHeight });
    },
    /** Where a point of the table shows in the host, in pixels from its top left. */
    locate(point: Vector3) {
      const { x, y } = point.clone().project(camera);
      return { left: ((x + 1) / 2) * view.width, top: ((1 - y) / 2) * view.height };
    },
    render() {
      CLOCK.value = (performance.now() / 1000) % 3600;
      renderer.render(scene, camera);
    },
    /** Compiles what the scene holds, hidden or not, while the rest goes on. */
    compile: () => renderer.compileAsync(scene, camera),
    rehearse,
    /** Once the graphics card has done all that it was asked, or has taken too long to be waited for. */
    async isReady() {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!fence) return;
      gl.flush();
      const from = performance.now();
      while (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - from < LONGEST_WAIT_MS) {
        // eslint-disable-next-line no-await-in-loop -- waits for the graphics card, and leaves the page alone meanwhile
        await pause(FENCE_CHECK_MS);
      }
      gl.deleteSync(fence);
    },
    /** Compiles and loads what the scene holds, out of sight. The shaders compile without holding the page. */
    async prepare() {
      await renderer.compileAsync(scene, camera);
      // A throw may have taken the canvas in the meantime.
      if (!canvas.isConnected) rehearse();
    },
    destroy() {
      // Another throw may have taken it already.
      if (canvas.parentElement !== host) return;
      canvas.remove();
      // Out of the page, it would keep the memory of a whole screen until the next throw, which gives it its size again.
      renderer.setSize(1, 1);
    },
  };
}

export type DiceStage = ReturnType<typeof createDiceStage>;
