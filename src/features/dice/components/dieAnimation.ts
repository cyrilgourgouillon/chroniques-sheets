import { Quaternion, Vec3 } from 'cannon-es';
import { t } from '@/shared/i18n';
import {
  Application, Color, Container, FillGradient, Graphics, Matrix, Rectangle, Sprite, Text, Texture, type Renderer,
} from 'pixi.js';
import {
  add, cross, dot, getDieMesh, mountDieFace, percentileDigits, scale, subtract, tetrahedronVertexLabels, unit, type Vector,
} from '../model/dieMesh';
import {
  simulateThrow, THROW_STEP_MS, type DiePose, type ThrowMotion,
} from '../model/throwPhysics';
import { createConfetti, createRain } from './criticalParticles';
import { createManualDieControl } from './manualDieControl';

const CAMERA = 4;
const LIGHT = unit([-0.55, 0.75, 1]);
const REFLECTION = unit([-0.33, 0.42, 1]);
const BEVEL_WIDTH = 0.105;

function mix(from: Color, to: Color, weight: number) {
  const target = to.toRgbArray();
  return new Color(from.toRgbArray().map((channel, index) => channel + (target[index] - channel) * weight));
}

function saturate(color: Color, factor: number) {
  const channels = color.toRgbArray();
  const midpoint = (Math.max(...channels) + Math.min(...channels)) / 2;
  return new Color(channels.map((channel) => Math.min(1, Math.max(0, midpoint + (channel - midpoint) * factor))));
}

function createMaterial(
  accent: Color,
  light: Color,
  dark: Color,
  numeral: FillGradient | number,
  { reflection = 0xf8efdc, edge = light }: { reflection?: number; edge?: Color } = {},
) {
  const shadow = mix(dark, accent, 0.17);
  const body = mix(dark, accent, 0.52);
  const tint = mix(shadow, accent, 0.67);
  const polish = mix(light, new Color(reflection), 0.5);
  const palette = Array.from({ length: 24 }, (_, index) => {
    const level = index / 23;
    return level < 0.65 ? mix(shadow, body, level / 0.65) : mix(body, polish, (level - 0.65) / 0.35);
  });
  const shadeIndex = (level: number) => Math.round(Math.min(1, Math.max(0, level)) * (palette.length - 1));
  const edges = palette.map((tone, index) => mix(tone, edge, 0.60 + (index / 23) * 0.23).toNumber());
  // Cache the face finishes by light level so animated dice share the same gradients.
  const finishes: FillGradient[] = [];
  const faceFill = (level: number) => {
    const index = shadeIndex(level);
    const tone = palette[index];
    finishes[index] ??= new FillGradient({
      type: 'radial',
      center: { x: 0.19, y: 0.14 },
      outerCenter: { x: 0.63, y: 0.49 },
      outerRadius: 0.78,
      colorStops: [
        { offset: 0, color: mix(tone, polish, index / 47).toNumber() },
        { offset: 0.31, color: mix(tone, light, index / 138).toNumber() },
        { offset: 0.62, color: mix(tone, dark, 0.36).toNumber() },
        { offset: 0.84, color: mix(tone, shadow, 0.49).toNumber() },
        { offset: 1, color: mix(shadow, tint, 0.74).toNumber() },
      ],
    });
    return finishes[index];
  };
  return {
    faceFill,
    shade: (level: number) => palette[shadeIndex(level)].toNumber(),
    edgeShade: (level: number) => edges[shadeIndex(level)],
    outline: dark.toNumber(),
    numeral,
    destroy() {
      finishes.forEach((fill) => fill.destroy());
      if (numeral instanceof FillGradient) numeral.destroy();
    },
  };
}

function getThemeMaterial(host: HTMLElement) {
  const style = getComputedStyle(host);
  const readColor = (token: string) => new Color(style.getPropertyValue(token).trim());
  return createMaterial(
    saturate(readColor('--red'), 1.38),
    saturate(readColor('--red-light'), 1.22),
    mix(new Color(0x08070b), readColor('--toolbar-start'), 0.32),
    new FillGradient({
      type: 'linear',
      colorStops: [
        { offset: 0, color: 0xfff1be },
        { offset: 0.43, color: readColor('--yellow').toNumber() },
        { offset: 0.72, color: 0xd29a3e },
        { offset: 1, color: 0xf6cb75 },
      ],
    }),
    { edge: saturate(readColor('--gold'), 1.42) },
  );
}

interface DieResult {
  sides: number;
  value: number;
  dropped: boolean;
  tens?: boolean;
  percentile?: boolean;
}

interface FlightFrame {
  radius: number;
  x: number;
  y: number;
  heightAboveTable: number;
  rotation?: Quaternion;
  settled: boolean;
  showMarks?: boolean;
  highlight?: number;
}

interface Flight {
  poses: DiePose[][];
  width: number;
  height: number;
  start: number;
  duration: number;
}

function readLandingFace(faces: ReturnType<typeof getDieMesh>['faces'], rotation: Quaternion, bottomRead: boolean) {
  const axis = rotation.conjugate().vmult(new Vec3(0, 0, bottomRead ? -1 : 1)).toArray();
  let index = 0;
  let alignment = -Infinity;
  faces.forEach(({ normal }, faceIndex) => {
    const facingTableAxis = dot(normal, axis);
    if (facingTableAxis > alignment) {
      index = faceIndex;
      alignment = facingTableAxis;
    }
  });
  return index;
}

function createShadow(shadowFill: FillGradient) {
  const view = new Graphics().circle(0, 0, 1).fill(shadowFill);
  function place(radius: number, heightAboveTable: number) {
    const shadowScale = 1 + heightAboveTable * 0.38;
    const offset = radius * (0.13 + heightAboveTable * 0.2);
    view.position.set(offset, offset);
    view.scale.set(radius * shadowScale, radius * 0.9 * shadowScale);
    view.alpha = 1 / shadowScale ** 2;
  }
  return { view, place };
}

function createNumeral(label: string, material: ReturnType<typeof createMaterial>) {
  const text = new Text({
    text: label,
    style: {
      fontFamily: 'Georgia, serif',
      fontSize: 48,
      fontWeight: 'bold',
      fill: material.numeral,
      stroke: { color: material.outline, width: 2.4 },
    },
  });
  text.anchor.set(0.5);
  return text;
}

function createNumeralTextures(renderer: Renderer, material: ReturnType<typeof createMaterial>) {
  const textures = new Map<string, Texture>();
  return {
    get(label: string) {
      const cached = textures.get(label);
      if (cached) return cached;
      const numeral = createNumeral(label, material);
      const {
        x, y, width, height,
      } = numeral.getLocalBounds();
      const frame = new Rectangle(x, y, width, height).pad(3);
      const texture = renderer.generateTexture({ target: numeral, resolution: 2, frame });
      numeral.destroy();
      textures.set(label, texture);
      return texture;
    },
    destroy() {
      textures.forEach((texture) => texture.destroy(true));
    },
  };
}

type ScreenPoint = [number, number];

/** Draw the two triangles in each cell of a perspective-projected numeral. */
function paintNumeral(graphics: Graphics, texture: Texture, points: ScreenPoint[], divisions: number, light: number) {
  const width = texture.width / divisions;
  const height = texture.height / divisions;
  const stride = divisions + 1;
  // Tint the whole engraving instead of blending overlapping triangles at different opacities.
  const brightness = Math.round(4 + 8 * light) / 12;
  const color = Math.round(255 * brightness) * 0x010101;
  for (let row = 0; row < divisions; row += 1) {
    for (let column = 0; column < divisions; column += 1) {
      const index = row * stride + column;
      const [topLeft, topRight, bottomLeft, bottomRight] = [
        points[index], points[index + 1], points[index + stride], points[index + stride + 1],
      ];
      const paintTriangle = (fromBottomRight: boolean) => {
        const origin = fromBottomRight ? bottomRight : topLeft;
        const [horizontal, vertical] = fromBottomRight ? [bottomLeft, topRight] : [topRight, bottomLeft];
        const direction = fromBottomRight ? -1 : 1;
        const a = (horizontal[0] - origin[0]) / (direction * width);
        const b = (horizontal[1] - origin[1]) / (direction * width);
        const c = (vertical[0] - origin[0]) / (direction * height);
        const d = (vertical[1] - origin[1]) / (direction * height);
        const u = (column + Number(fromBottomRight)) * width;
        const v = (row + Number(fromBottomRight)) * height;
        const matrix = new Matrix(a, b, c, d, origin[0] - a * u - c * v, origin[1] - b * u - d * v);
        const area = Math.abs((a * d - b * c) * width * height);
        const edge = Math.max(Math.hypot(a, b) * width, Math.hypot(c, d) * height);
        const overlap = Math.min(0.25, (1.25 * edge) / area);
        const centerX = (origin[0] + horizontal[0] + vertical[0]) / 3;
        const centerY = (origin[1] + horizontal[1] + vertical[1]) / 3;
        // Adjacent triangle clips need a small overlap to avoid antialiasing seams in the engraving.
        const clip = [origin, horizontal, vertical].flatMap(([x, y]) => [
          x + (x - centerX) * overlap, y + (y - centerY) * overlap,
        ]);
        graphics.poly(clip).fill({
          texture, matrix, textureSpace: 'global', color,
        });
      };
      paintTriangle(false);
      paintTriangle(true);
    }
  }
}

function createDie(
  {
    sides, value, dropped, tens,
  }: DieResult,
  shadowFill: FillGradient,
  styles: {
    theme: ReturnType<typeof createMaterial>;
    dropped: ReturnType<typeof createMaterial>;
    numerals: ReturnType<typeof createNumeralTextures>;
    droppedNumerals: ReturnType<typeof createNumeralTextures>;
  },
  finalPose?: DiePose,
) {
  const mesh = getDieMesh(sides, value);
  const { labels } = mesh;
  const drawnFace = Math.max(0, mesh.faceIndex);
  const landingIndex = finalPose ? readLandingFace(mesh.faces, finalPose.rotation, sides === 4) : drawnFace;
  const landingFace = mesh.faces[landingIndex];
  const mount = landingIndex === drawnFace
    ? (point: Vector) => point
    : mountDieFace(mesh.faces[drawnFace], landingFace, sides === 10);
  const staticNormal = sides === 4 ? scale(landingFace.normal, -1) : landingFace.normal;
  const staticRight = cross(landingFace.up, staticNormal);
  const shadow = createShadow(shadowFill);
  const facets = new Graphics();
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 512;
  glowCanvas.height = 512;
  const glowContext = glowCanvas.getContext('2d');
  if (!glowContext) throw new Error('Canvas 2D unavailable');
  const glowTexture = Texture.from(glowCanvas);
  const glow = new Sprite(glowTexture);
  glow.anchor.set(0.5);
  let glowRadius = -1;
  let glowHighlight = -1;
  const faces = mesh.faces.map((face, index) => {
    const digits = sides === 4 ? tetrahedronVertexLabels(mesh.faces, labels, face) : labels.slice(index, index + 1);
    const marks = digits.map((digit, corner) => {
      let label = digit;
      if (tens) label = `${digit}0`;
      else if (/^[69]$/.test(digit)) label = `${digit}\u0332`;
      const { width, height } = styles.numerals.get(label);
      const vertex = face.vertices[corner];
      const offset = sides === 4 ? scale(subtract(vertex, face.center), 0.49) : [0, 0, 0] as Vector;
      const center = add(face.center, offset);
      const up = sides === 4 ? unit(offset) : face.up;
      const right = cross(up, face.normal);
      const radius = face.radius * (sides === 4 ? 0.52 : 1);
      const size = Math.min((radius * 1.5) / width, (radius * 1.2) / height);
      const offsets = [-0.5, 0, 0.5];
      const points = offsets.flatMap((y) => offsets.map((x) => (
        mount(add(add(center, scale(right, x * width * size)), scale(up, -y * height * size)))
      )));
      return {
        label,
        points,
        corners: [points[0], points[2], points[6], points[8]],
      };
    });
    return {
      vertices: face.vertices.map(mount),
      normal: mount(face.normal),
      center: mount(face.center),
      bevelNormals: face.bevelNormals.map(mount),
      marks,
    };
  });
  // Custom expressions such as d7 have no standard die in this set.
  const result = labels.length === 0 ? createNumeral(String(value), styles.theme) : undefined;
  const resultBounds = result?.getLocalBounds();
  const view = new Container();
  view.addChild(shadow.view, glow, facets);
  if (result) view.addChild(result);
  const transformed = new Vec3();

  function draw({
    radius, x: viewX, y: viewY, rotation, settled, heightAboveTable, showMarks = true, highlight = 0,
  }: FlightFrame) {
    const useDroppedStyle = settled && dropped;
    const material = useDroppedStyle ? styles.dropped : styles.theme;
    const numerals = useDroppedStyle ? styles.droppedNumerals : styles.numerals;
    const orient = (point: Vector): Vector => {
      if (rotation) {
        transformed.set(...point);
        return rotation.vmult(transformed, transformed).toArray();
      }
      return [dot(point, staticRight), dot(point, landingFace.up), dot(point, staticNormal)];
    };
    const project = ([px, py, pz]: Vector): ScreenPoint => {
      const perspective = radius * (CAMERA / (CAMERA - pz));
      return [px * perspective, -py * perspective];
    };
    view.position.set(viewX, viewY);
    shadow.place(radius, heightAboveTable);
    const outlines = faces.map((face) => face.vertices.map((point) => project(orient(point))));
    const landingEmphasis = settled ? 1 : 0;
    if (result && resultBounds) {
      result.visible = settled;
      result.scale.set(Math.min((radius * 0.95) / resultBounds.width, (radius * 0.7) / resultBounds.height));
    }
    facets.clear();
    glow.visible = Boolean(highlight);
    const glowDirty = highlight > 0 && (radius !== glowRadius || highlight !== glowHighlight);
    if (glowDirty) {
      glowContext.clearRect(0, 0, 512, 512);
      glowContext.globalAlpha = Math.min(1, highlight * 8);
      glowContext.fillStyle = '#ffd15c';
      glowContext.shadowColor = '#ffd15c';
      glowContext.shadowBlur = Math.max(18, radius * 0.55);
      glowContext.beginPath();
    }

    faces.forEach((face, faceIndex) => {
      const normal = orient(face.normal);
      const center = orient(face.center);
      const visibility = dot(normal, unit([-center[0], -center[1], CAMERA - center[2]]));
      if (visibility <= 0) return;

      const light = Math.max(0, dot(normal, LIGHT));
      const isLandingFace = faceIndex === drawnFace;
      const outline = outlines[faceIndex];
      const [centerX, centerY] = project(center);
      const inset = outline.map(([x, y]) => ({
        x: x + (centerX - x) * BEVEL_WIDTH,
        y: y + (centerY - y) * BEVEL_WIDTH,
      }));
      const glint = Math.max(0, dot(normal, REFLECTION)) ** 8;
      const facingLight = 0.18 + light * 0.55 + glint * 0.12;
      facets.poly(outline.flat()).fill(material.shade(facingLight * 0.65));
      outline.forEach((point, edgeIndex) => {
        const next = (edgeIndex + 1) % outline.length;
        const bevelLight = Math.max(0, dot(orient(face.bevelNormals[edgeIndex]), LIGHT));
        facets.poly([...point, ...outline[next], inset[next].x, inset[next].y, inset[edgeIndex].x, inset[edgeIndex].y])
          .fill(material.edgeShade(0.18 + facingLight * 0.37 + bevelLight * 0.31));
      });
      facets.roundShape(inset, radius * 0.055, true)
        .fill(material.faceFill(facingLight + (isLandingFace ? landingEmphasis * 0.04 : 0)));
      // Draw behind the opaque facets so only the silhouette glows.
      if (glowDirty) {
        glowContext.moveTo(256 + outline[0][0], 256 + outline[0][1]);
        outline.slice(1).forEach(([px, py]) => glowContext.lineTo(256 + px, 256 + py));
        glowContext.closePath();
      }
      if (showMarks && visibility > 0.22) {
        const fade = (visibility - 0.22) * (sides === 4 ? 5 : 3);
        const lighting = Math.min(1, fade) * (isLandingFace || sides === 4 ? 1 : 1 - landingEmphasis * 0.68);
        const divisions = radius < 28 ? 1 : 2;
        face.marks.forEach(({ label, points, corners }) => {
          const plane = divisions === 1 ? corners : points;
          paintNumeral(facets, numerals.get(label), plane.map((point) => project(orient(point))), divisions, lighting);
        });
      }
    });
    if (glowDirty) {
      glowContext.fill();
      glowTexture.source.update();
      glowRadius = radius;
      glowHighlight = highlight;
    }
  }

  return {
    view, body: facets, glow, draw, destroy() { view.destroy({ children: true }); glowTexture.destroy(true); },
  };
}

export async function createDieAnimation(
  host: HTMLElement,
  roll: DieResult[],
  critical: 'reussite' | 'echec' | null,
  modifierText: HTMLElement | null,
  reducedMotion: boolean,
  launch: ThrowMotion & { size: number; manual: boolean },
) {
  const results = roll.flatMap((die) => {
    if (die.sides !== 100) return [die];
    const [tens, ones] = percentileDigits(die.value);
    return [
      {
        ...die, sides: 10, value: tens, tens: true, percentile: true,
      },
      {
        ...die, sides: 10, value: ones, percentile: true,
      },
    ];
  });
  const app = new Application();
  await app.init({
    preference: 'canvas',
    width: host.clientWidth,
    height: host.clientHeight,
    resolution: Math.min(window.devicePixelRatio, 2),
    autoDensity: true,
    backgroundAlpha: 0,
    autoStart: false,
  });
  const shadowFill = new FillGradient({
    type: 'radial',
    colorStops: [
      { offset: 0, color: '#1d0e087d' },
      { offset: 0.58, color: '#1d0e0859' },
      { offset: 1, color: '#1d0e0800' },
    ],
  });
  const material = getThemeMaterial(host);
  const droppedMaterial = createMaterial(
    new Color(0x5c5c5c),
    new Color(0x929292),
    new Color(0x202020),
    0xf3f3f3,
    { reflection: 0xffffff },
  );
  const numerals = createNumeralTextures(app.renderer, material);
  const droppedNumerals = createNumeralTextures(app.renderer, droppedMaterial);
  const styles = {
    theme: material, dropped: droppedMaterial, numerals, droppedNumerals,
  };
  function layout() {
    const { width, height } = app.screen;
    const aspect = Math.min((width / height) * 1.35, 2.4);
    const columns = Math.min(results.length, Math.max(1, Math.ceil(Math.sqrt(results.length * aspect))));
    const rows = Math.ceil(results.length / columns);
    const radius = Math.min(
      Math.min(54, Math.min(width, height) * 0.1) * launch.size,
      width / (columns * 2.45),
      (height * 0.44) / (rows * 2.45),
    );
    return {
      width, height, radius, columns, rows, centerX: width / 2, centerY: height / 2,
    };
  }

  let placement = layout();
  function simulate(sides: number[], start: number, gesture?: ThrowMotion['gesture']): Flight {
    const width = placement.width / placement.radius;
    const height = placement.height / placement.radius;
    const poses = reducedMotion ? [] : simulateThrow(sides, width, height, { ...launch, gesture });
    return {
      width, height, poses, start, duration: Math.max(0, poses.length - 1) * THROW_STEP_MS,
    };
  }

  const automatic = launch.manual ? undefined : simulate(results.map(({ sides }) => sides), 0);
  const dice = results.map((result, index) => {
    const waiting = launch.manual ? { ...result, value: 1 } : result;
    return createDie(waiting, shadowFill, styles, automatic?.poses.at(-1)?.[index]);
  });
  const flights: (Flight | undefined)[] = results.map(() => undefined);
  const controls: HTMLButtonElement[] = [];
  const offsets = results.map(() => ({ x: 0, y: 0 }));
  const table = new Container({ sortableChildren: true });
  table.addChild(...dice.map(({ view }) => view));
  app.stage.addChild(table);
  app.canvas.dataset.diceCount = String(dice.length);
  app.canvas.setAttribute('aria-hidden', 'true');
  const interpolatedRotation = new Quaternion();
  let duration = automatic?.duration ?? Infinity;
  let elapsedTime = -1;
  let drawParticles: ((seconds: number) => void) | undefined;

  function diePosition(index: number, offset = offsets[index]) {
    const {
      radius, columns, rows, centerX, centerY,
    } = placement;
    const pitch = radius * 2.45;
    const row = Math.floor(index / columns);
    const rowSize = Math.min(columns, dice.length - row * columns);
    const column = index % columns;
    return {
      x: Math.max(radius, Math.min(placement.width - radius, centerX + (column - (rowSize - 1) / 2) * pitch + offset.x)),
      y: Math.max(radius, Math.min(placement.height - radius, centerY + (row - (rows - 1) / 2) * pitch + offset.y)),
    };
  }

  let groupAnchor: number | undefined;
  let groupOffset = { x: 0, y: 0 };
  function groupPositions(anchor: number, offset: { x: number; y: number }) {
    const base = dice.map((_, index) => diePosition(index, { x: 0, y: 0 }));
    const relative = base.map((point) => ({
      x: (point.x - base[anchor].x) * (2.1 / 2.45),
      y: (point.y - base[anchor].y) * (2.1 / 2.45),
    }));
    const desired = diePosition(anchor, offset);
    const { radius, width, height } = placement;
    const xs = relative.map((point) => point.x);
    const ys = relative.map((point) => point.y);
    const x = Math.max(radius - Math.min(...xs), Math.min(width - radius - Math.max(...xs), desired.x));
    const y = Math.max(radius - Math.min(...ys), Math.min(height - radius - Math.max(...ys), desired.y));
    return relative.map((point) => ({ x: x + point.x, y: y + point.y }));
  }

  function drawDice(time: number) {
    const {
      radius, centerX, centerY, width, height,
    } = placement;
    dice.forEach((die, index) => {
      const { view, draw: drawDie } = die;
      const flight = automatic ?? flights[index];
      const flightIndex = index;
      const elapsed = flight ? Math.max(0, time - flight.start) : 0;
      const settled = Boolean(flight && elapsed >= flight.duration);
      const step = elapsed / THROW_STEP_MS;
      const frameIndex = Math.floor(step);
      const current = settled ? flight?.poses.at(-1) : flight?.poses[frameIndex];
      const pose = current?.[flightIndex];
      const target = (settled ? pose : flight?.poses[frameIndex + 1]?.[flightIndex]) ?? pose;
      if (pose && target) {
        const fraction = step - frameIndex;
        const interpolate = (from: number, to: number) => from + (to - from) * fraction;
        // Keep automatic throws inset from the viewport edge.
        const inset = automatic ? radius : 0;
        const scaleX = (width - 2 * inset) / flight.width;
        const scaleY = (height - 2 * inset) / flight.height;
        const worldScale = Math.min(radius, scaleX, scaleY);
        const [x, y, z] = pose.position;
        const [nextX, nextY, nextZ] = target.position;
        const heightAboveTable = interpolate(pose.heightAboveTable, target.heightAboveTable);
        pose.rotation.slerp(target.rotation, fraction, interpolatedRotation);
        view.zIndex = interpolate(z, nextZ);
        drawDie({
          radius: worldScale * (1 + Math.min(heightAboveTable * 0.075, 0.26)),
          x: centerX + scaleX * interpolate(x, nextX),
          y: centerY - scaleY * interpolate(y, nextY),
          heightAboveTable,
          rotation: interpolatedRotation,
          settled,
        });
        return;
      }

      const { x, y } = groupAnchor === undefined ? diePosition(index) : groupPositions(groupAnchor, groupOffset)[index];
      const control = controls[index];
      let highlight = 0;
      if (!flight && control) {
        control.style.left = `${x}px`;
        control.style.top = `${y}px`;
        control.style.setProperty('--dice-control-size', `${radius * 2.2}px`);
        highlight = control.matches(':hover') || document.activeElement === control || control.hasAttribute('data-grabbed') ? 0.26 : 0.12;
      }
      drawDie({
        radius,
        x,
        y,
        heightAboveTable: 0,
        settled,
        showMarks: Boolean(flight),
        highlight,
      });
    });
  }

  function draw(time: number, resized = false) {
    if (elapsedTime < duration || resized) {
      drawDice(Math.min(time, duration));
      if (time >= duration) {
        const bounds = dice.map(({ body }) => body.getBounds());
        const left = Math.min(...bounds.map(({ minX }) => minX));
        const right = Math.max(...bounds.map(({ maxX }) => maxX));
        const top = Math.min(...bounds.map(({ minY }) => minY));
        const bottom = Math.max(...bounds.map(({ maxY }) => maxY));
        const annotationWidth = placement.centerX * 2 - 24;
        const center = Math.max(12, Math.min((left + right) / 2, placement.width - 12));
        const availableWidth = 2 * Math.min(center - 8, placement.width - center - 8);
        const annotations = host.parentElement?.style;
        annotations?.setProperty('--dice-group-center', `${center}px`);
        annotations?.setProperty('--dice-annotation-width', `${Math.min(annotationWidth, availableWidth)}px`);
        annotations?.setProperty('--dice-group-top', `${top}px`);
        if (modifierText) {
          const rightEdge = placement.width - modifierText.offsetWidth - 8;
          modifierText.style.setProperty('left', `${Math.min(right + 8, rightEdge)}px`);
          modifierText.style.setProperty('top', `${(top + bottom) / 2}px`);
        }
      }
    }
    elapsedTime = time;
    if (drawParticles && time >= duration) drawParticles((time - duration) / 1000);
    app.render();
  }

  let frame = 0;
  let pulseFrame = 0;
  const observer = new ResizeObserver(() => {
    app.renderer.resize(host.clientWidth, host.clientHeight);
    placement = layout();
    draw(elapsedTime, true);
  });
  return {
    play(onLand: () => void) {
      host.appendChild(app.canvas);
      observer.observe(host);
      if (reducedMotion && !launch.manual) {
        draw(duration);
        onLand();
        return;
      }

      if (!reducedMotion && critical === 'reussite') {
        const confetti = createConfetti();
        const keptDie = dice[results.findIndex(({ dropped }) => !dropped)];
        app.stage.addChildAt(confetti.view, 0);
        drawParticles = (time) => {
          confetti.draw(time, keptDie.view.position, placement.radius);
        };
      } else if (!reducedMotion && critical === 'echec') {
        const rain = createRain();
        app.stage.addChildAt(rain.view, 0);
        drawParticles = (time) => rain.draw(time, placement.width, placement.height);
      }

      const start = performance.now();
      let landedAt: number | undefined;
      const step = (now: number) => {
        frame = 0;
        const lands = landedAt === undefined && now - start >= duration;
        if (lands) landedAt = now;
        const time = landedAt === undefined ? now - start : duration + (now - landedAt);
        draw(time);
        if (lands) {
          if (drawParticles) app.canvas.dataset.criticalEffect = critical === 'reussite' ? 'confetti' : 'rain';
          onLand();
        }
        const active = automatic || flights.some((flight) => flight && time < flight.start + flight.duration);
        if ((active && time < duration) || (drawParticles && landedAt !== undefined)) {
          frame = requestAnimationFrame(step);
        }
      };
      if (launch.manual) {
        results.forEach((result, index) => {
          const { sides, percentile, tens } = result;
          const label = percentile ? t(tens ? 'rollPercentileTens' : 'rollPercentileOnes') : t('rollDie', { sides });

          const control = createManualDieControl(label, tens ? 'd%' : `d${sides}`, (offset) => {
            groupOffset = offset;
            draw(elapsedTime, true);
          }, (offset) => {
            if (flights.some(Boolean)) return;
            const positions = groupPositions(index, offset);
            const { x, y } = positions[index];
            const { centerX, centerY, radius } = placement;
            const distance = Math.hypot(offset.x, offset.y);
            const flight = simulate(results.map((item) => item.sides), performance.now() - start, {
              x: (x - centerX) / radius,
              y: (centerY - y) / radius,
              origins: positions.map((point) => ({ x: (point.x - centerX) / radius, y: (centerY - point.y) / radius })),
              heading: distance ? Math.atan2(-offset.y, offset.x) : Math.atan2(y - centerY, centerX - x),
              speed: distance ? Math.min(42, 12 + (distance / radius) * 8) : 25,
            });
            flights.fill(flight);
            results.forEach((item, dieIndex) => {
              dice[dieIndex].destroy();
              const die = createDie(item, shadowFill, styles, flight.poses.at(-1)?.[dieIndex]);
              dice[dieIndex] = die;
              table.addChild(die.view);
            });
            const focused = controls.some((item) => document.activeElement === item);
            controls.forEach((item) => item.remove());
            groupAnchor = undefined;
            duration = flight.start + flight.duration;
            if (focused) host.closest('dialog')?.querySelector<HTMLButtonElement>('.dice-manual-tools button')?.focus();
            if (!frame) frame = requestAnimationFrame(step);
          });
          control.addEventListener('pointerdown', () => {
            if (flights.some(Boolean)) return;
            groupAnchor = index;
            groupOffset = { x: 0, y: 0 };
            draw(elapsedTime, true);
          });
          const ungroup = () => {
            if (flights.some(Boolean)) return;
            groupAnchor = undefined;
            groupOffset = { x: 0, y: 0 };
            draw(elapsedTime, true);
          };
          ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((type) => control.addEventListener(type, ungroup));
          controls.push(control);
          host.appendChild(control);
          ['pointerenter', 'pointerleave', 'focus', 'blur'].forEach((type) => control.addEventListener(type, () => draw(elapsedTime, true)));
        });
        controls[0]?.focus({ preventScroll: true });
      }
      draw(0);
      if (launch.manual && !reducedMotion) {
        const pulseStart = performance.now();
        const pulse = (now: number) => {
          dice.forEach((die, index) => {
            if (!flights[index]) {
              const { glow } = die;
              glow.alpha = 0.72 + 0.28 * Math.cos((now - pulseStart) / 500);
            }
          });
          app.render();
          if (!flights.every(Boolean)) {
            pulseFrame = requestAnimationFrame(pulse);
          }
        };
        pulseFrame = requestAnimationFrame(pulse);
      }
      if (automatic) frame = requestAnimationFrame(step);
    },
    destroy() {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(pulseFrame);
      observer.disconnect();
      controls.forEach((control) => control.remove());
      dice.forEach((die) => die.destroy());
      app.destroy({ removeView: true }, { children: true });
      numerals.destroy();
      droppedNumerals.destroy();
      material.destroy();
      droppedMaterial.destroy();
      shadowFill.destroy();
    },
  };
}
