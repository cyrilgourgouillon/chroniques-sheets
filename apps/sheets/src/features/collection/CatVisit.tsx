import { useEffect, useRef, useState } from 'react';
import {
  drawVisit, FLIGHT, PACE_MS, PURRS_FOR, showPixels, STROLL, type Doing,
} from '@/features/appearance';
import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import { prefersStillness } from '@chroniques/dice-3d/graphics';
import { remember, useCat, type Cat } from './model';

/** Nobody has touched anything for that long: the players are talking. */
const QUIET_MS = 90_000;
const LOOKS_EVERY_MS = 5000;
/** The size of a pixel of the drawing, as in the styles. */
const PIXEL = 3;
const ACTIVITY = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll'] as const;
/** The pointer alone does not scare it: it has to come close to stroke it. */
const FRIGHTS = ['pointerdown', 'keydown', 'wheel', 'scroll'] as const;

/** Once each time the app is opened. */
let hasCome = false;

/** Waits for a quiet moment, once, then tells that the cat may come. */
function useQuietMoment(isAwaited: boolean, onQuiet: () => void) {
  const latest = useRef(onQuiet);
  latest.current = onQuiet;
  useEffect(() => {
    if (!isAwaited) return undefined;
    let last = Date.now();
    const onActivity = () => { last = Date.now(); };
    ACTIVITY.forEach((name) => window.addEventListener(name, onActivity, { capture: true, passive: true }));
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') onActivity();
      else if (Date.now() - last >= QUIET_MS) latest.current();
    }, LOOKS_EVERY_MS);
    return () => {
      ACTIVITY.forEach((name) => window.removeEventListener(name, onActivity, { capture: true }));
      window.clearInterval(timer);
    };
  }, [isAwaited]);
}

/** Walks in from the right, sits, purrs when it is stroked, and runs away as soon as the game goes on. */
export function VisitingCat({ look, isWelcome, onGone }: { look: Cat; isWelcome: boolean; onGone: () => void }) {
  const spot = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cat = useRef<{ doing: Doing; since: number; away: number }>({ doing: 'coming', since: 0, away: Infinity });
  const start = (doing: Doing) => Object.assign(cat.current, { doing, since: 0 });

  useEffect(() => {
    const paint = () => {
      const { doing, since, away } = cat.current;
      if (canvas.current) showPixels(canvas.current, drawVisit(look, doing, since));
      if (spot.current) spot.current.style.translate = `${away * PIXEL}px`;
    };
    // From its place to beyond the edge of the window.
    const wayOut = () => Math.ceil((window.innerWidth - (spot.current?.offsetLeft ?? 0)) / PIXEL);
    cat.current.away = wayOut();
    paint();
    const timer = window.setInterval(() => {
      const now = cat.current;
      now.since += 1;
      if (now.doing === 'coming') {
        now.away = Math.max(0, now.away - STROLL);
        if (!now.away) start('sitting');
      }
      if (now.doing === 'purring' && now.since > PURRS_FOR) start('sitting');
      if (now.doing === 'leaving') {
        now.away += FLIGHT;
        if (now.away > wayOut()) onGone();
      }
      paint();
    }, PACE_MS);
    const flee = ({ type, target }: Event) => {
      const isStroke = type === 'pointerdown' && target instanceof Node && spot.current?.contains(target);
      if (!isStroke && cat.current.doing !== 'leaving') start('leaving');
    };
    FRIGHTS.forEach((name) => window.addEventListener(name, flee, { capture: true, passive: true }));
    return () => {
      window.clearInterval(timer);
      FRIGHTS.forEach((name) => window.removeEventListener(name, flee, { capture: true }));
    };
  }, [onGone, look]);

  useEffect(() => { if (!isWelcome) start('leaving'); }, [isWelcome]);

  return (
    <div ref={spot} className="cat-visit">
      <canvas ref={canvas} />
      {/* Out of the way of the keyboard, which scares it anyway. */}
      <button
        type="button"
        tabIndex={-1}
        aria-label={look.name ? t('strokeCatNamed', { name: look.name }) : t('strokeCat')}
        onClick={() => {
          if (cat.current.doing === 'leaving') return;
          start('purring');
          navigator.vibrate?.([40, 50, 40, 50, 40, 50, 40]);
        }}
      />
    </div>
  );
}

/** The cat of the long rests, once it has come to know the players. Nothing else may be going on. */
export default function CatVisit({ isQuiet }: { isQuiet: boolean }) {
  const cat = useCat();
  const { data } = useSheet();
  const [isHere, setIsHere] = useState(false);
  const [leave] = useState(() => () => setIsHere(false));
  useQuietMoment(cat !== null && isQuiet && !isHere && !hasCome, () => {
    if (prefersStillness()) return;
    hasCome = true;
    remember('visit', fieldText(data.nom_personnage));
    setIsHere(true);
  });
  return isHere && cat ? <VisitingCat look={cat} isWelcome={isQuiet} onGone={leave} /> : null;
}
