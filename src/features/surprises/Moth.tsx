import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MovingPicture } from '@/features/appearance';
import { INK } from '@/features/appearance/pixels/layers';
import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { drawRows } from '@/features/appearance/pixels/rows';
import { remember } from '@/features/collection';
import { t } from '@/shared/i18n';
import './Secrets.css';

/** The time to type another number: an empty field is not an empty purse yet. */
const EMPTY_FOR_MS = 1200;
const FLIES_FOR = 44;
const SKY = { width: 72, height: 30 };

const WINGS = [
  ['aa...aa', 'abaoaba', '.aboba.', '..aoa..', '..a.a..'],
  ['.......', '..aoa..', '.aboba.', '.aboba.', '..a.a..'],
  ['..a.a..', '..aoa..', '..bob..', '..aoa..', '.......'],
].map((rows) => drawRows(rows, { o: INK, a: '#a5896a', b: '#d9c19a' }));

/** Out of the purse, around the light, and away. */
export function drawMoth(tick: number) {
  const picture = new PixelGrid(SKY.width, SKY.height);
  if (tick >= FLIES_FOR) return picture;
  const x = 4 + tick * 1.45 + Math.sin(tick * 0.55) * 4;
  const y = 22 - tick * 0.5 + Math.sin(tick * 0.8) * 3.5;
  picture.stamp(WINGS[[0, 1, 2, 1][tick % 4]], Math.round(x), Math.round(y));
  // The dust of so many quiet years.
  for (const [start, drift] of [[0, -1], [3, 1], [6, 0]]) {
    const age = tick - start;
    if (age >= 0 && age < 9) picture.set(6 + drift * Math.floor(age / 2) + start, 26 - Math.floor(age / 3), age < 5 ? '#cfc3ad' : '#a2967f');
  }
  return picture;
}

/** Something lived at the bottom of the purse. It leaves with the last coin. */
export default function Moth({ coins, who }: { coins: number; who: string }) {
  const before = useRef(coins);
  const spot = useRef<HTMLSpanElement>(null);
  const [flight, setFlight] = useState<{ count: number; x: number; y: number } | null>(null);
  useEffect(() => {
    const wasFull = before.current > 0;
    if (coins > 0) before.current = coins;
    if (coins > 0 || !wasFull) return undefined;
    const timer = window.setTimeout(() => {
      before.current = 0;
      const place = spot.current?.getBoundingClientRect();
      setFlight((last) => ({ count: (last?.count ?? 0) + 1, x: place?.left ?? 0, y: place?.top ?? 0 }));
      remember('moth', who);
    }, EMPTY_FOR_MS);
    return () => window.clearTimeout(timer);
  }, [coins, who]);
  return (
    <span ref={spot} className="moth-spot">
      {flight && createPortal(
        <span className="moth" style={{ left: flight.x, top: flight.y }}>
          <MovingPicture key={flight.count} className="moth-flight" label={t('secretMoth')} draw={drawMoth} stillAt={10} endsAt={FLIES_FOR} />
        </span>,
        document.body,
      )}
    </span>
  );
}
