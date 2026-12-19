import { Quaternion, Vec3 } from 'cannon-es';
import {
  Application, Color, Container, FillGradient, Graphics, Matrix, Rectangle, Text, type Renderer, type Texture,
} from 'pixi.js';
import {
  add, cross, dot, getDieMesh, mountDieFace, percentileDigits, scale, subtract, tetrahedronVertexLabels, unit, type Vector,
} from '../model/dieMesh';
import {
  simulateThrow, THROW_STEP_MS, type DiePose, type ThrowMotion,
} from '../model/throwPhysics';
import { createConfetti, createRain } from './criticalParticles';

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
}

interface FlightFrame {
  radius: number;
  x: number;
  y: number;
  heightAboveTable: number;
  rotation?: Quaternion;
  settled: boolean;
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
  view.addChild(shadow.view, facets);
  if (result) view.addChild(result);
  const transformed = new Vec3();

  function draw({
    radius, x: viewX, y: viewY, rotation, settled, heightAboveTable,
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

      if (visibility > 0.22) {
        const fade = (visibility - 0.22) * (sides === 4 ? 5 : 3);
        const lighting = Math.min(1, fade) * (isLandingFace || sides === 4 ? 1 : 1 - landingEmphasis * 0.68);
        const divisions = radius < 28 ? 1 : 2;
        face.marks.forEach(({ label, points, corners }) => {
          const plane = divisions === 1 ? corners : points;
          paintNumeral(facets, numerals.get(label), plane.map((point) => project(orient(point))), divisions, lighting);
        });
      }
    });
  }

  return { view, body: facets, draw };
}

export async function createDieAnimation(
  host: HTMLElement,
  roll: DieResult[],
  critical: 'reussite' | 'echec' | null,
  modifierText: HTMLElement | null,
  reducedMotion: boolean,
  launch: ThrowMotion & { size: number },
) {
  const results = roll.flatMap((die) => {
    if (die.sides !== 100) return [die];
    const [tens, ones] = percentileDigits(die.value);
    return [
      {
        ...die, sides: 10, value: tens, tens: true,
      },
      { ...die, sides: 10, value: ones },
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
  const tableWidth = placement.width / placement.radius;
  const tableHeight = placement.height / placement.radius;
  const frames = reducedMotion ? [] : simulateThrow(results.map(({ sides }) => sides), tableWidth, tableHeight, launch);
  const lastFrame = frames.at(-1);
  const duration = lastFrame ? (frames.length - 1) * THROW_STEP_MS : 0;
  const dice = results.map((result, index) => createDie(result, shadowFill, styles, lastFrame?.[index]));
  const table = new Container({ sortableChildren: true });
  table.addChild(...dice.map(({ view }) => view));
  app.stage.addChild(table);
  app.canvas.dataset.diceCount = String(dice.length);
  const interpolatedRotation = new Quaternion();
  let elapsedTime = -1;
  let drawParticles: ((seconds: number) => void) | undefined;

  function drawDice(time: number) {
    const {
      radius, columns, rows, centerX, centerY,
    } = placement;
    const settled = time >= duration;
    const step = time / THROW_STEP_MS;
    const frameIndex = Math.floor(step);
    const current = settled ? lastFrame : frames[frameIndex];
    const next = frames[frameIndex + 1];
    const fraction = step - frameIndex;
    const interpolate = (from: number, to: number) => from + (to - from) * fraction;
    const scaleX = placement.width / tableWidth;
    const scaleY = placement.height / tableHeight;
    const worldScale = Math.min(radius, scaleX, scaleY);

    dice.forEach((die, index) => {
      const { view, draw: drawDie } = die;
      const pose = current?.[index];
      const target = next?.[index] ?? pose;
      if (pose && target) {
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

      const pitch = radius * 2.45;
      const row = Math.floor(index / columns);
      const rowSize = Math.min(columns, dice.length - row * columns);
      const column = index % columns;
      drawDie({
        radius,
        x: centerX + (column - (rowSize - 1) / 2) * pitch,
        y: centerY + (row - (rows - 1) / 2) * pitch,
        heightAboveTable: 0,
        settled,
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
  const observer = new ResizeObserver(() => {
    app.renderer.resize(host.clientWidth, host.clientHeight);
    placement = layout();
    draw(elapsedTime, true);
  });
  return {
    play(onLand: () => void) {
      host.appendChild(app.canvas);
      observer.observe(host);
      if (reducedMotion) {
        draw(duration);
        onLand();
        return;
      }

      if (critical === 'reussite') {
        const confetti = createConfetti();
        const keptDie = dice[results.findIndex(({ dropped }) => !dropped)];
        app.stage.addChildAt(confetti.view, 0);
        drawParticles = (time) => {
          confetti.draw(time, keptDie.view.position, placement.radius);
        };
      } else if (critical === 'echec') {
        const rain = createRain();
        app.stage.addChildAt(rain.view, 0);
        drawParticles = (time) => rain.draw(time, placement.width, placement.height);
      }

      const start = performance.now();
      let landedAt: number | undefined;
      draw(0);
      const step = (now: number) => {
        const lands = landedAt === undefined && now - start >= duration;
        if (lands) landedAt = now;
        const time = landedAt === undefined ? now - start : duration + (now - landedAt);
        draw(time);
        if (lands) {
          if (drawParticles) app.canvas.dataset.criticalEffect = critical === 'reussite' ? 'confetti' : 'rain';
          onLand();
        }
        if (time < duration || drawParticles) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    },
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      app.destroy({ removeView: true }, { children: true });
      numerals.destroy();
      droppedNumerals.destroy();
      material.destroy();
      droppedMaterial.destroy();
      shadowFill.destroy();
    },
  };
}
