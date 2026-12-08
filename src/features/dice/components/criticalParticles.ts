import { Container, Graphics, type PointData } from 'pixi.js';

const CONFETTI_COLORS = [0xffd451, 0xf87186, 0x4dd6a0, 0xb78aff, 0x61ccfa];
const TAU = Math.PI * 2;

export function createConfetti() {
  const view = new Container();
  const pieces = Array.from({ length: 108 }, (_, index) => {
    const angle = ((index + Math.random()) / 108) * TAU;
    const speed = 135 + Math.random() * 255;
    const shape = new Graphics();
    if (index % 4 === 0) shape.circle(0, 0, 3.5);
    else shape.roundRect(-3, -5, 6, 10, 1);
    shape.fill(CONFETTI_COLORS[index % CONFETTI_COLORS.length]);
    view.addChild(shape);
    return {
      shape,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 125,
      angle,
      spin: (index % 2 === 0 ? 1 : -1) * (4 + Math.random() * 6),
    };
  });

  function draw(time: number, origin: PointData, radius: number) {
    const scale = Math.max(0.65, radius / 54);
    view.position.copyFrom(origin);
    view.scale.set(scale);
    pieces.forEach((piece) => {
      const {
        shape, vx, vy, angle, spin,
      } = piece;
      shape.position.set(vx * time, vy * time + 175 * time ** 2);
      shape.rotation = angle + spin * time;
      shape.scale.x = 0.25 + 0.75 * Math.abs(Math.cos(angle + spin * time));
      shape.alpha = Math.max(0, 1 - Math.max(0, time - 1.35) / 1.4);
    });
  }

  return { view, draw };
}

export function createRain() {
  const view = new Graphics();
  const drops = Array.from({ length: 360 }, (_, index) => ({
    x: (index * 0.61803398875) % 1,
    phase: (index * 0.41421356237) % 1,
    speed: 480 + Math.random() * 420,
    length: 13 + Math.random() * 16,
    alpha: 0.28 + Math.random() * 0.38,
  }));

  function draw(time: number, width: number, height: number) {
    const count = Math.min(drops.length, Math.max(100, Math.round((width * height) / 3400)));
    const span = height + 60;
    view.clear();
    for (let index = 0; index < count; index += 1) {
      const drop = drops[index];
      const distance = time * drop.speed;
      const x = ((drop.x * width + distance * 0.22) % (width + 20)) - 10;
      const y = ((drop.phase * span + distance) % span) - 30;
      view.moveTo(x, y).lineTo(x - drop.length * 0.22, y - drop.length)
        .stroke({ color: 0xbcd8f2, width: 1.25, alpha: drop.alpha });
    }
  }

  return { view, draw };
}
