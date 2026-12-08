import {
  Application, Color, Container, FillGradient, Graphics, Text,
} from 'pixi.js';
import {
  dot, getDieMesh, unit, type Vector,
} from '../model/dieMesh';
import { createThrowPath, positionOnAxis, type ThrowPath } from '../model/throwPath';
import { createConfetti, createRain } from './criticalParticles';

const THROW_DURATION_MS = 1500;
const TAU = 2 * Math.PI;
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

function rotation(x: number, y: number, z: number) {
  const [sinX, sinY, sinZ] = [Math.sin(x), Math.sin(y), Math.sin(z)];
  const [cosX, cosY, cosZ] = [Math.cos(x), Math.cos(y), Math.cos(z)];
  return ([px, py, pz]: Vector): Vector => {
    const y1 = py * cosX - pz * sinX;
    const z1 = py * sinX + pz * cosX;
    const x2 = px * cosY + z1 * sinY;
    return [x2 * cosZ - y1 * sinZ, x2 * sinZ + y1 * cosZ, z1 * cosY - px * sinY];
  };
}

interface DieResult {
  sides: number;
  value: number;
  dropped: boolean;
}

interface FlightFrame {
  progress: number;
  radius: number;
  width: number;
  height: number;
  targetX: number;
  targetY: number;
  index: number;
  path: ThrowPath;
  settled: boolean;
}

interface Footprint {
  left: number;
  right: number;
  above: number;
  below: number;
}

function bouncePosition(
  {
    progress, width, height, targetX, targetY, path,
  }: FlightFrame,
  footprint: Footprint,
): [number, number] {
  const travel = 1 - (1 - progress) ** 2;
  const left = footprint.left + 2;
  const topEdge = footprint.above + 2;
  const lateralSpan = width - footprint.right - 2 - left;
  const verticalSpan = height - footprint.below - 2 - topEdge;
  const destinationX = (targetX - left) / lateralSpan;
  const destinationY = (targetY - topEdge) / verticalSpan;
  return [
    left + lateralSpan * positionOnAxis(path.x, destinationX, travel),
    topEdge + verticalSpan * positionOnAxis(path.y, destinationY, travel),
  ];
}

const lift = (progress: number) => Math.max(0, 1 - progress / 0.54) * Math.sin(progress * 16) ** 2;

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

  function draw(frame: FlightFrame) {
    const height = lift(frame.progress);
    const radius = frame.radius * (0.95 + height * 0.16);
    view.position.set(...bouncePosition(frame, {
      left: radius, right: radius, above: radius, below: radius,
    }));
    shadow.place(radius, height);
    sphere.scale.set(radius);
    numeral.scale.set(radius * numeralScale);
    numeral.visible = frame.settled;
  }

  return { view, body: sphere, draw };
}

function createDie(
  { sides, value, dropped }: DieResult,
  shadowFill: FillGradient,
  themeMaterial: ReturnType<typeof createMaterial>,
) {
  const { faces, labels, faceIndex: landingIndex } = getDieMesh(sides, value);
  const landing = faces[landingIndex];
  const shadow = createShadow(shadowFill);
  const facets = new Graphics();
  const numbers = labels.map((label) => createNumeral(
    sides === 10 && (label === '6' || label === '9') ? `${label}\u0332` : label,
    themeMaterial,
  ));
  const numberSizes = numbers.map((text) => {
    const { width, height } = text.getLocalBounds();
    return { width, height };
  });
  const view = new Container();
  view.addChild(shadow.view, facets, ...numbers);
  let material = themeMaterial;

  function draw(frame: FlightFrame) {
    const {
      progress, radius, index, path, settled,
    } = frame;
    if (settled && dropped && material !== DROPPED_MATERIAL) {
      material = DROPPED_MATERIAL;
      numbers.forEach((text) => {
        const { style } = text;
        style.fill = material.numeral;
        style.stroke = { color: material.outline, width: 2.4 };
      });
    }
    const remaining = (1 - progress) ** 2;
    const turn = rotation(
      path.y.direction * TAU * (1.55 + (index % 3) * 0.17) * remaining,
      path.x.direction * TAU * (1.84 + (index % 4) * 0.14) * remaining,
      path.x.direction * TAU * 0.8 * remaining,
    );
    // The rolled face defines the resting axes. At progress 1 its normal is
    // straight toward the camera and its number is level with the screen.
    const orient = (point: Vector): Vector => turn([
      dot(point, landing.right), dot(point, landing.up), dot(point, landing.normal),
    ]);
    // Height changes the apparent size and shadow. Travel stays in the plane of the table.
    const heightAboveTable = lift(progress);
    const project = ([px, py, pz]: Vector) => {
      const perspective = radius * (1 + heightAboveTable * 0.16) * (CAMERA / (CAMERA - pz));
      return [px * perspective, -py * perspective];
    };
    const outlines = faces.map((face) => face.vertices.map((point) => project(orient(point))));
    const points = outlines.flat();
    const xs = points.map(([px]) => px);
    const ys = points.map(([, py]) => py);
    view.position.set(...bouncePosition(frame, {
      left: -Math.min(...xs),
      right: Math.max(...xs),
      above: -Math.min(...ys),
      below: Math.max(...ys),
    }));
    shadow.place(radius, heightAboveTable);
    const landingEmphasis = Math.max(0, (progress - 0.85) / 0.15);
    facets.clear();
    faces.forEach((face, faceIndex) => {
      const text = numbers[faceIndex];
      const normal = orient(face.normal);
      const center = orient(face.center);
      const visibility = dot(normal, unit([-center[0], -center[1], CAMERA - center[2]]));
      text.visible = visibility > 0.22;
      if (visibility <= 0) return;

      const light = Math.max(0, dot(normal, LIGHT));
      const isLandingFace = faceIndex === landingIndex;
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
  const dice = results.map((result) => (result.sides === 100
    ? createSphere(result.value, shadowFill, sphereFill!, material)
    : createDie(result, shadowFill, material)));
  const paths = dice.map(() => createThrowPath());
  app.stage.addChild(...dice.map(({ view }) => view));
  app.canvas.dataset.diceCount = String(dice.length);
  const stagger = Math.min(35, 170 / Math.max(1, dice.length - 1));
  const duration = THROW_DURATION_MS + (dice.length - 1) * stagger;
  let elapsedTime = 0;
  let drawParticles: ((seconds: number) => void) | undefined;

  function layout() {
    const { width, height } = app.screen;
    const diceWidth = width - (modifierText ? modifierText.offsetWidth + 8 : 0);
    const aspect = Math.min((diceWidth / height) * 1.35, 2.4);
    const columns = Math.min(dice.length, Math.max(1, Math.ceil(Math.sqrt(dice.length * aspect))));
    const rows = Math.ceil(dice.length / columns);
    const radius = Math.min(
      54,
      Math.min(width, height) * 0.1,
      (diceWidth - 16) / (columns * 2.45),
      (height * 0.44) / (rows * 2.45),
    );
    const pitch = radius * 2.45;
    const centerX = diceWidth / 2;
    const centerY = height / 2;
    return {
      width, height, radius, columns, rows, pitch, centerX, centerY,
    };
  }

  let placement = layout();
  function drawDice(time: number) {
    const {
      width, height, radius, columns, rows, pitch, centerX, centerY,
    } = placement;
    dice.forEach((die, index) => {
      const { view, draw: drawDie } = die;
      const delay = index * stagger;
      view.visible = time >= delay;
      if (!view.visible) return;

      const row = Math.floor(index / columns);
      const rowSize = Math.min(columns, dice.length - row * columns);
      const column = index % columns;
      const targetX = centerX + (column - (rowSize - 1) / 2) * pitch;
      const targetY = centerY + (row - (rows - 1) / 2) * pitch;
      const progress = Math.min(1, (time - delay) / THROW_DURATION_MS);
      drawDie({
        progress,
        radius,
        width,
        height,
        targetX,
        targetY,
        index,
        path: paths[index],
        settled: time >= duration,
      });
    });
  }

  function draw(time: number, resized = false) {
    if (elapsedTime < duration || resized) {
      drawDice(Math.min(time, duration));
      if (time >= duration) {
        const bounds = dice.map(({ body }) => body.getBounds());
        const annotations = host.parentElement?.style;
        annotations?.setProperty('--dice-group-center', `${placement.centerX}px`);
        annotations?.setProperty('--dice-annotation-width', `${placement.centerX * 2 - 24}px`);
        annotations?.setProperty('--dice-group-top', `${Math.min(...bounds.map(({ minY }) => minY))}px`);
        annotations?.setProperty('--dice-group-bottom', `${Math.max(...bounds.map(({ maxY }) => maxY))}px`);
        modifierText?.style.setProperty('left', `${Math.max(...bounds.map(({ maxX }) => maxX)) + 8}px`);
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
    play(reducedMotion: boolean, onLand: () => void) {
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
