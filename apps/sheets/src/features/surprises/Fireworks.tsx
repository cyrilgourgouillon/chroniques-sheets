import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import { createPortal } from 'react-dom';
import { prefersStillness } from '@chroniques/dice-3d/graphics';
import { useMagic } from './magic';

/** A pixel of the drawing, on the screen. */
const PIXEL = 5;
const COLORS = [['#fff3b0', '#ffc93c', '#f08a24'], ['#ffd3e0', '#ff5f93', '#b52765'], ['#d3f5ff', '#4cc4f5', '#2467c9'], ['#e0ffd1', '#6fdc6a', '#1f8f57'], ['#eadcff', '#a878ff', '#5b38c4']];
const SHOTS = 11;
const EVERY = 0.42;
const RISES = 0.75;
const BURSTS = 1.5;
const LASTS = SHOTS * EVERY + RISES + BURSTS;

/** Where each rocket bursts, from 0 to 1. Spread out, and always the same: the dice alone draw random numbers. */
const shots = Array.from({ length: SHOTS }, (_, index) => ({
  at: index * EVERY,
  x: 0.12 + ((index * 0.618) % 1) * 0.76,
  y: 0.16 + ((index * 0.382 + 0.2) % 1) * 0.3,
  sparks: 36 + (index % 3) * 12,
  reach: 0.15 + ((index * 0.27) % 1) * 0.08,
  colors: COLORS[index % COLORS.length],
}));

function paint(context: CanvasRenderingContext2D, seconds: number) {
  const { canvas: { width, height } } = context;
  const pen = context;
  pen.clearRect(0, 0, width, height);
  const dot = (x: number, y: number, color: string, size = 1) => {
    pen.fillStyle = color;
    pen.fillRect(Math.round(x), Math.round(y), size, size);
  };
  for (const {
    at, x, y, sparks, reach, colors,
  } of shots) {
    const age = seconds - at;
    const [left, top] = [x * width, y * height];
    if (age > 0 && age < RISES) {
      const climbed = 1 - (1 - age / RISES) ** 2;
      const now = height + (top - height) * climbed;
      dot(left, now, '#fff3b0', 2);
      for (let step = 1; step < 6; step += 1) dot(left + Math.sin(step + age * 20) * 0.7, now + step * 2.4, step < 3 ? '#ffc93c' : '#9a5a24');
    }
    const burst = (age - RISES) / BURSTS;
    if (burst > 0 && burst < 1) {
      const radius = reach * Math.min(width, height * 1.6) * (1 - (1 - burst) ** 3);
      const tone = colors[Math.min(2, Math.floor(burst * 3))];
      for (let spark = 0; spark < sparks; spark += 1) {
        // Each ring of sparks opens at its own pace, then falls.
        const angle = (spark / sparks) * Math.PI * 2;
        const share = [1, 0.62, 0.84][spark % 3];
        const isGone = burst > 0.62 && (spark + Math.floor(seconds * 12)) % 3 === 0;
        const fall = burst ** 2 * height * 0.07;
        // The tail that it leaves behind, while it still goes up.
        if (burst < 0.6) for (const late of [0.9, 0.8]) dot(left + Math.cos(angle) * radius * share * late, top + Math.sin(angle) * radius * share * late + fall, colors[2]);
        if (!isGone) dot(left + Math.cos(angle) * radius * share, top + Math.sin(angle) * radius * share + fall, tone, burst < 0.45 ? 2 : 1);
      }
      if (burst < 0.12) pen.fillRect(Math.round(left) - 2, Math.round(top) - 2, 5, 5);
    }
  }
}

function Show({ onOver }: { onOver: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return undefined;
    Object.assign(context.canvas, { width: Math.ceil(window.innerWidth / PIXEL), height: Math.ceil(window.innerHeight / PIXEL) });
    // One burst of each colour, held still.
    if (prefersStillness()) {
      paint(context, 2.6);
      const timer = window.setTimeout(onOver, 2500);
      return () => window.clearTimeout(timer);
    }
    const start = performance.now();
    let frame = 0;
    let drawn = -1;
    const run = (now: number) => {
      const seconds = (now - start) / 1000;
      // Twenty pictures a second are plenty for such large pixels.
      const step = Math.floor(seconds * 20);
      if (step !== drawn) paint(context, seconds);
      drawn = step;
      if (seconds < LASTS) frame = requestAnimationFrame(run);
      else onOver();
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [onOver]);
  return createPortal(<canvas ref={canvas} className="fireworks" aria-hidden="true" />, document.body);
}

/** A good game deserves some. */
export default function Fireworks() {
  const { fireworks } = useMagic();
  const [over, setOver] = useState(fireworks);
  const end = useCallback(() => setOver(fireworks), [fireworks]);
  return fireworks === over ? null : <Show key={fireworks} onOver={end} />;
}
