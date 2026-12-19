import { Quaternion, Vec3 } from 'cannon-es';
import {
  Application, Color, Container, FillGradient, Graphics, Text,
} from 'pixi.js';
import {
  dot, getDieMesh, unit, type Vector,
} from '../model/dieMesh';
import { simulateThrow, THROW_STEP_MS, type DiePose } from '../model/throwPhysics';
import { createConfetti, createRain } from './criticalParticles';

const CAMERA = 4;
const LIGHT = unit([-0.55, 0.75, 1]);
const REFLECTION = unit([-0.33, 0.42, 1]);
const BEVEL_WIDTH = 0.115;

function mix(from: Color, to: Color, weight: number) {
  const target = to.toRgbArray();
  return new Color(from.toRgbArray().map((channel, index) => channel + (target[index] - channel) * weight));
}

function createMaterial(base: Color, light: Color, dark: Color, numeral: Color) {
  const shadow = mix(dark, base, 0.38);
  const polish = mix(light, numeral, 0.22);
  const palette = Array.from({ length: 32 }, (_, index) => {
    const level = index / 31;
    return (level < 0.5 ? mix(shadow, base, level * 2) : mix(base, polish, (level - 0.5) * 2)).toNumber();
  });
  return {
    shade: (level: number) => palette[Math.round(Math.min(1, Math.max(0, level)) * 31)],
    outline: dark.toNumber(),
    glint: mix(light, numeral, 0.72).toNumber(),
    numeral: numeral.toNumber(),
  };
}

function getThemeMaterial(host: HTMLElement) {
  const style = getComputedStyle(host);
  const readColor = (token: string) => new Color(style.getPropertyValue(token).trim());
  return createMaterial(
    readColor('--red'),
    readColor('--red-light'),
    readColor('--toolbar-start'),
    readColor('--parch'),
  );
}

const DROPPED_MATERIAL = createMaterial(
  new Color(0x5c5c5c),
  new Color(0x929292),
  new Color(0x292929),
  new Color(0xf3f3f3),
);

interface DieResult {
  sides: number;
  value: number;
  dropped: boolean;
}

interface FlightFrame {
  radius: number;
  x: number;
  y: number;
  heightAboveTable: number;
  rotation?: Quaternion;
  settled: boolean;
}

function readLandingFace(faces: ReturnType<typeof getDieMesh>['faces'], rotation: Quaternion) {
  const up = rotation.conjugate().vmult(new Vec3(0, 0, 1)).toArray();
  let index = 0;
  let alignment = -Infinity;
  faces.forEach(({ normal }, faceIndex) => {
    const facingUp = dot(normal, up);
    if (facingUp > alignment) {
      index = faceIndex;
      alignment = facingUp;
    }
  });
  return { index, alignment };
}

function createShadow(shadowFill: FillGradient) {
  const view = new Graphics().circle(0, 0, 1).fill(shadowFill);
  function place(radius: number, heightAboveTable: number) {
    const scale = 1 + heightAboveTable * 0.38;
    const offset = radius * (0.13 + heightAboveTable * 0.2);
    view.position.set(offset, offset);
    view.scale.set(radius * scale, radius * 0.9 * scale);
    view.alpha = 1 / scale ** 2;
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

function createSphere(
  value: number,
  shadowFill: FillGradient,
  sphereFill: FillGradient,
  material: ReturnType<typeof createMaterial>,
) {
  const view = new Container();
  const shadow = createShadow(shadowFill);
  const sphere = new Graphics().circle(0, 0, 1).fill(sphereFill);
  const numeral = createNumeral(String(value), material);
  const size = numeral.getLocalBounds();
  const numeralScale = Math.min(1.21 / size.width, 0.94 / size.height);
  view.addChild(shadow.view, sphere, numeral);

  function draw({
    radius, heightAboveTable, x, y, settled,
  }: FlightFrame) {
    const projectedRadius = radius * 0.95;
    view.position.set(x, y);
    shadow.place(radius, heightAboveTable);
    sphere.scale.set(projectedRadius);
    numeral.scale.set(projectedRadius * numeralScale);
    numeral.visible = settled;
  }

  return { view, body: sphere, draw };
}

function createDie(
  { sides, value, dropped }: DieResult,
  shadowFill: FillGradient,
  themeMaterial: ReturnType<typeof createMaterial>,
  finalPose?: DiePose,
) {
  const { faces, labels, faceIndex: drawnFace } = getDieMesh(sides, value);
  const landing = finalPose ? readLandingFace(faces, finalPose.rotation) : { index: drawnFace, alignment: 1 };
  const landingFace = faces[landing.index];
  const showCenteredResult = landing.alignment < 0.78;
  const shadow = createShadow(shadowFill);
  const facets = new Graphics();
  const engravings = [...labels];
  // Keep the engravings fixed during playback while showing the drawn value on the upper face.
  [engravings[landing.index], engravings[drawnFace]] = [engravings[drawnFace], engravings[landing.index]];
  const numbers = engravings.map((label) => createNumeral(
    sides === 10 && (label === '6' || label === '9') ? `${label}\u0332` : label,
    themeMaterial,
  ));
  // A tetrahedron rests on a point facing the camera. Steeply tilted dice also need a readable result.
  const result = showCenteredResult ? createNumeral(String(value), themeMaterial) : undefined;
  const resultBounds = result?.getLocalBounds();
  const numberSizes = numbers.map((text) => {
    const { width, height } = text.getLocalBounds();
    return { width, height };
  });
  const view = new Container();
  view.addChild(shadow.view, facets, ...numbers);
  if (result) view.addChild(result);
  const transformed = new Vec3();
  let material = themeMaterial;

  function draw({
    radius, x: viewX, y: viewY, rotation, settled, heightAboveTable,
  }: FlightFrame) {
    if (settled && dropped && material !== DROPPED_MATERIAL) {
      material = DROPPED_MATERIAL;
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
      return [dot(point, landingFace.right), dot(point, landingFace.up), dot(point, landingFace.normal)];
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
      const text = numbers[faceIndex];
      const normal = orient(face.normal);
      const center = orient(face.center);
      const visibility = dot(normal, unit([-center[0], -center[1], CAMERA - center[2]]));
      text.visible = visibility > 0.22 && !(settled && showCenteredResult);
      if (visibility <= 0) return;

      const light = Math.max(0, dot(normal, LIGHT));
      const isLandingFace = faceIndex === landing.index && !showCenteredResult;
      const outline = outlines[faceIndex];
      const [centerX, centerY] = project(center);
      const inset = outline.map(([x, y]) => [
        x + (centerX - x) * BEVEL_WIDTH,
        y + (centerY - y) * BEVEL_WIDTH,
      ]);
      const glint = Math.max(0, dot(normal, REFLECTION)) ** 14;
      facets.poly(outline.flat()).fill(material.outline);
      outline.forEach((point, edgeIndex) => {
        const next = (edgeIndex + 1) % outline.length;
        const bevelLight = dot(orient(face.bevelNormals[edgeIndex]), LIGHT);
        facets.poly([...point, ...outline[next], ...inset[next], ...inset[edgeIndex]])
          .fill(material.shade(0.35 + bevelLight * 0.66));
      });
      facets.poly(inset.flat())
        .fill(material.shade(0.18 + light * 0.65 + glint * 0.14))
        .stroke({ color: material.outline, width: 0.75, alpha: 0.55 });

      if (isLandingFace && landingEmphasis > 0) {
        facets.poly(inset.flat()).stroke({ color: material.glint, width: 0.9, alpha: landingEmphasis * 0.72 });
      }

      if (text.visible) {
        const right = orient(face.right);
        const up = orient(face.up);
        text.position.set(centerX, centerY);
        text.rotation = Math.atan2(-right[1], right[0]);
        const faceRadius = radius * face.radius;
        const size = numberSizes[faceIndex];
        const fontScale = Math.min((faceRadius * 1.5) / size.width, (faceRadius * 1.2) / size.height);
        const perspective = CAMERA / (CAMERA - center[2]);
        text.scale.set(
          fontScale * perspective * Math.hypot(right[0], right[1]),
          fontScale * perspective * Math.hypot(up[0], up[1]),
        );
        text.alpha = Math.min(1, (visibility - 0.22) * 3) * (isLandingFace ? 1 : 1 - landingEmphasis * 0.68);
      }
    });
  }

  return { view, body: facets, draw };
}

export async function createDieAnimation(
  host: HTMLElement,
  results: DieResult[],
  critical: 'reussite' | 'echec' | null,
  modifierText: HTMLElement | null,
  reducedMotion: boolean,
) {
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
  const sphereFill = results.some(({ sides }) => sides === 100) ? new FillGradient({
    type: 'radial',
    center: { x: 0.31, y: 0.26 },
    outerCenter: { x: 0.5, y: 0.5 },
    outerRadius: 0.5,
    colorStops: [
      { offset: 0, color: material.glint },
      { offset: 0.28, color: material.shade(0.92) },
      { offset: 0.7, color: material.shade(0.52) },
      { offset: 1, color: material.shade(0.07) },
    ],
  }) : null;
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
  const dice = results.map((result, index) => (result.sides === 100
    ? createSphere(result.value, shadowFill, sphereFill!, material)
    : createDie(result, shadowFill, material, lastFrame?.[index])));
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
      shadowFill.destroy();
      sphereFill?.destroy();
    },
  };
}
