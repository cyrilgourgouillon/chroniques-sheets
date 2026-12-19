import { Quaternion, Vec3 } from 'cannon-es';
import {
  Application, Color, Container, FillGradient, Graphics, Text,
} from 'pixi.js';
import {
  add, cross, dot, getDieMesh, mountDieFace, percentileDigits, scale, subtract, tetrahedronVertexLabels, unit, type Vector,
} from '../model/dieMesh';
import { simulateThrow, THROW_STEP_MS, type DiePose } from '../model/throwPhysics';
import { createConfetti, createRain } from './criticalParticles';

const CAMERA = 4;
const LIGHT = unit([-0.55, 0.75, 1]);
const REFLECTION = unit([-0.33, 0.42, 1]);
const BEVEL_WIDTH = 0.045;

function mix(from: Color, to: Color, weight: number) {
  const target = to.toRgbArray();
  return new Color(from.toRgbArray().map((channel, index) => channel + (target[index] - channel) * weight));
}

function createMaterial(accent: Color, light: Color, dark: Color, numeral: FillGradient | number, reflection = 0xf8efdc) {
  const shadow = mix(dark, accent, 0.17);
  const body = mix(dark, accent, 0.52);
  const tint = mix(shadow, accent, 0.67);
  const polish = mix(light, new Color(reflection), 0.5);
  const palette = Array.from({ length: 24 }, (_, index) => {
    const level = index / 23;
    return level < 0.65 ? mix(shadow, body, level / 0.65) : mix(body, polish, (level - 0.65) / 0.35);
  });
  const shadeIndex = (level: number) => Math.round(Math.min(1, Math.max(0, level)) * (palette.length - 1));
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
    readColor('--red'),
    readColor('--red-light'),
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

function createDie(
  {
    sides, value, dropped, tens,
  }: DieResult,
  shadowFill: FillGradient,
  themeMaterial: ReturnType<typeof createMaterial>,
  droppedMaterial: ReturnType<typeof createMaterial>,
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
      const text = createNumeral(label, themeMaterial);
      const size = text.getLocalBounds();
      const vertex = face.vertices[corner];
      const offset = sides === 4 ? scale(subtract(vertex, face.center), 0.56) : [0, 0, 0] as Vector;
      const center = add(face.center, offset);
      const up = sides === 4 ? unit(offset) : face.up;
      return {
        text,
        size,
        center: mount(center),
        up: mount(up),
        right: mount(cross(up, face.normal)),
        radius: face.radius * (sides === 4 ? 0.63 : 1),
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
  const numbers = faces.flatMap(({ marks }) => marks.map(({ text }) => text));
  // Custom expressions such as d7 have no standard die in this set.
  const result = labels.length === 0 ? createNumeral(String(value), themeMaterial) : undefined;
  const resultBounds = result?.getLocalBounds();
  const view = new Container();
  view.addChild(shadow.view, facets, ...numbers);
  if (result) view.addChild(result);
  const transformed = new Vec3();
  let material = themeMaterial;

  function draw({
    radius, x: viewX, y: viewY, rotation, settled, heightAboveTable,
  }: FlightFrame) {
    if (settled && dropped && material !== droppedMaterial) {
      material = droppedMaterial;
      const numerals = result ? [...numbers, result] : numbers;
      numerals.forEach((text) => {
        const { style } = text;
        style.fill = material.numeral;
        style.stroke = { color: material.outline, width: 2.4 };
      });
    }
    const orient = (point: Vector): Vector => {
      if (rotation) {
        transformed.set(...point);
        return rotation.vmult(transformed, transformed).toArray();
      }
      return [dot(point, staticRight), dot(point, landingFace.up), dot(point, staticNormal)];
    };
    const project = ([px, py, pz]: Vector) => {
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
      face.marks.forEach((mark) => {
        const { text } = mark;
        text.visible = visibility > 0.22;
      });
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
          .fill(material.shade(0.18 + facingLight * 0.37 + bevelLight * 0.31));
      });
      facets.roundShape(inset, radius * 0.055, true)
        .fill(material.faceFill(facingLight + (isLandingFace ? landingEmphasis * 0.04 : 0)));

      face.marks.forEach((mark) => {
        const { text, size } = mark;
        if (!text.visible) return;
        const right = orient(mark.right);
        const up = orient(mark.up);
        const position = orient(mark.center);
        const [x, y] = project(position);
        text.position.set(x, y);
        text.rotation = Math.atan2(-right[1], right[0]);
        const faceRadius = radius * mark.radius;
        const fontScale = Math.min((faceRadius * 1.5) / size.width, (faceRadius * 1.2) / size.height);
        const perspective = CAMERA / (CAMERA - position[2]);
        text.scale.set(
          fontScale * perspective * Math.hypot(right[0], right[1]),
          fontScale * perspective * Math.hypot(up[0], up[1]),
        );
        text.alpha = Math.min(1, (visibility - 0.22) * 3) * (isLandingFace || sides === 4 ? 1 : 1 - landingEmphasis * 0.68);
      });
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
    0xffffff,
  );
  function layout() {
    const { width, height } = app.screen;
    const diceWidth = width - (modifierText ? modifierText.offsetWidth + 8 : 0);
    const aspect = Math.min((diceWidth / height) * 1.35, 2.4);
    const columns = Math.min(results.length, Math.max(1, Math.ceil(Math.sqrt(results.length * aspect))));
    const rows = Math.ceil(results.length / columns);
    const tableWidth = Math.max(1, diceWidth - 24);
    const tableHeight = Math.max(1, height * 0.65);
    const radius = Math.min(
      54,
      Math.min(width, height) * 0.1,
      tableWidth / (columns * 2.45),
      (height * 0.44) / (rows * 2.45),
    );
    return {
      width, height, radius, columns, rows, tableWidth, tableHeight, centerX: diceWidth / 2, centerY: height * 0.48,
    };
  }

  let placement = layout();
  const tableWidth = placement.tableWidth / placement.radius;
  const tableHeight = placement.tableHeight / placement.radius;
  const frames = reducedMotion ? [] : simulateThrow(results.map(({ sides }) => sides), tableWidth, tableHeight);
  const lastFrame = frames.at(-1);
  const duration = lastFrame ? (frames.length - 1) * THROW_STEP_MS : 0;
  const dice = results.map((result, index) => createDie(result, shadowFill, material, droppedMaterial, lastFrame?.[index]));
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
    const worldScale = Math.min(radius, placement.tableWidth / tableWidth, placement.tableHeight / tableHeight);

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
          x: centerX + worldScale * interpolate(x, nextX),
          y: centerY - worldScale * interpolate(y, nextY),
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
        modifierText?.style.setProperty('left', `${right + 8}px`);
        modifierText?.style.setProperty('top', `${(top + bottom) / 2}px`);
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
      material.destroy();
      droppedMaterial.destroy();
      shadowFill.destroy();
    },
  };
}
