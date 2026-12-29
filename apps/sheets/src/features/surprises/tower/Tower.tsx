import {
  useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { showPixels } from '@/features/appearance';
import { catWalking, satCat, type CatLook } from '@/features/appearance/pixels/cat';
import {
  recordTower, remember, useCat, useCollection,
} from '@/features/collection';
import { diceSetOf } from '@/features/dice/model';
import { useShowThrow } from '@/features/dice/hooks/useThrowShown';
import { t } from '@/shared/i18n';
import { getPreferences } from '@/shared/preferences';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import Icon from '@/shared/ui/common/Icon';
import {
  advance, carry, createTower, letGo, tilt, turn, type Tower as TowerState,
} from './engine';
import { RADIUS } from './shapes';
import { createTowerStage, type Place } from './stage';
import './Tower.css';

/** The bar at the bottom of the page: the one of the dice, or that of the chapters on a phone. */
const BARS = '.dock-in, .chapters';
/** How large a die is, for the size of the screen. In pixels. */
const [SHARE, SMALLEST, LARGEST] = [0.066, 29, 54];
/** What the tools take at the top. */
const TOOLS = 76;
/** A finger that has hardly moved, for hardly any time, turns the die instead of carrying it. In pixels, and in milliseconds. */
const [STILL, BRIEF] = [6, 350];
/** Pixels in a second, for who plays with the arrows, and how much slower with Shift. */
const [ARROW_SPEED, CAREFUL] = [190, 0.3];
const ARROWS: Readonly<Record<string, readonly [x: number, y: number]>> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};
/** How much the wheel turns before the die does, and by how much it does then. */
const [NOTCH, NUDGE] = [50, Math.PI / 36];
/** The tower has the time to come down, and longer when the cat has something to do with it. */
const [OVER_AFTER, OVER_AFTER_CAT] = [1.3, 2.7];
/** The cat sits on the bar, not too far. Each of its pixels is as large as when it comes and visits. */
const [CAT_PIXEL, CAT_AWAY] = [3, 190];

function placeIn(host: HTMLElement): Place {
  const { top, width, height } = host.getBoundingClientRect();
  const tops = [...document.querySelectorAll(BARS)].filter((bar) => bar.getClientRects().length).map((bar) => bar.getBoundingClientRect().top - top);
  const radius = Math.min(LARGEST, Math.max(SMALLEST, Math.min(width, height) * SHARE)) * (getPreferences().diceSize / 100);
  return {
    width, height, floor: Math.min(height, ...tops), radius,
  };
}

/** The cat, sitting on the bar or in the air. */
function drawCat(canvas: HTMLCanvasElement, look: CatLook, tower: TowerState, place: Place, scale: number) {
  const { cat, time } = tower;
  if (!cat) return;
  const isLeaping = cat.phase === 'leaping';
  const picture = isLeaping ? catWalking(look, 0) : satCat(look, Math.floor(time * 5));
  showPixels(canvas, cat.phase === 'watching' ? picture.mirrored() : picture);
  const { style } = canvas;
  style.width = `${picture.width * CAT_PIXEL}px`;
  style.translate = `${place.width / 2 + cat.x * scale - (picture.width * CAT_PIXEL) / 2}px ${place.floor + (cat.y + (isLeaping ? tower.lift : 0)) * scale - picture.height * CAT_PIXEL}px`;
}

/** The dice that stand, in large, and how far the record is. */
function Score({ count, best, isRecord }: { count: number; best: number; isRecord: boolean }) {
  return (
    <div className="tower-score" data-record={isRecord || undefined} aria-hidden="true">
      {/* Another number is another element: it arrives with a small jump. */}
      <b key={count}>{count}</b>
      <p>
        {t(count === 1 ? 'towerOne' : 'towerMany')}
        {best > 0 && (
          <small>
            {isRecord ? <Icon name="star" /> : <i style={{ '--share': Math.min(1, count / best) } as CSSProperties} />}
            {isRecord ? t('raceNewRecord') : t('towerBest', { count: best })}
          </small>
        )}
      </p>
    </div>
  );
}

/** The finger that carries the die: where it was, and what it has done since it is down. */
interface Grip {
  pointer: number;
  x: number;
  y: number;
  since: number;
  /** The die that it took. The next one is not for it. */
  die: number | undefined;
  gone: number;
}

/** One die on top of the other, by hand, on the edge of the bar of the dice. Nobody has ever finished it. */
export default function Tower({ onClose }: { onClose: () => void }) {
  const { data } = useSheet();
  const cat = useCat();
  const { tower: record } = useCollection();
  const dialog = useRef<HTMLDialogElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const sat = useRef<HTMLCanvasElement>(null);
  const tower = useRef<TowerState | null>(null);
  /** Pixels of the screen for each one of the physics. */
  const scale = useRef(1);
  const grip = useRef<Grip | null>(null);
  const arrows = useRef(new Set<string>());
  const [game, setGame] = useState(0);
  const [count, setCount] = useState(0);
  const [isOver, setIsOver] = useState(false);
  const [isRecord, setIsRecord] = useState(false);
  const who = fieldText(data.nom_personnage).trim() || t('unnamed');
  // The sheet does not change during a game.
  const [guest] = useState(() => ({ set: diceSetOf(data), cat, who }));
  const best = useRef(record?.dice ?? 0);
  const [isTouch] = useState(() => window.matchMedia('(pointer: coarse)').matches);
  const end = useRef(onClose);
  end.current = onClose;

  useShowThrow(true);
  useEffect(() => {
    dialog.current?.showModal();
    // Otherwise the first button would answer to the first key.
    dialog.current?.focus();
  }, []);
  useEffect(() => remember('tower', guest.who), [guest]);

  useEffect(() => {
    const { current: host } = table;
    if (!host) return undefined;
    let stage: ReturnType<typeof createTowerStage>;
    try {
      stage = createTowerStage(host, guest.set);
    } catch (error) {
      console.error('The dice could not be drawn.', error);
      end.current();
      return undefined;
    }
    let place = placeIn(host);
    /** The page goes a little dark, down to the bar. */
    const shade = () => host.style.setProperty('--tower-floor', `${place.floor}px`);
    shade();
    const state = createTower({
      width: (place.width / place.radius) * RADIUS,
      height: ((place.floor - TOOLS) / place.radius) * RADIUS,
      seed: Math.floor(Date.now() % 0x7fffffff) + game,
      catAt: guest.cat && (Math.min(CAT_AWAY, place.width * 0.3) / place.radius) * RADIUS,
    });
    tower.current = state;
    grip.current = null;
    setIsOver(false);
    setIsRecord(false);
    setCount(0);
    const fit = () => {
      place = placeIn(host);
      Object.assign(state, { width: (place.width / place.radius) * RADIUS, height: ((place.floor - TOOLS) / place.radius) * RADIUS });
      shade();
      stage.resize(place);
      stage.draw(state);
    };
    stage.show();
    const observer = new ResizeObserver(fit);
    observer.observe(host);
    let [counted, isDone, last, frame] = [0, false, performance.now(), 0];
    let phase: TowerState['phase'] = 'holding';

    const follow = () => {
      if (state.count > counted) {
        counted = state.count;
        setCount(counted);
        // One die is no tower. The record is safe at once: one may leave without letting it all fall.
        if (counted > Math.max(1, best.current)) {
          best.current = counted;
          recordTower(counted, guest.who);
          setIsRecord(true);
        }
      }
      if (state.phase !== phase) {
        phase = state.phase;
        if (phase === 'fallen') navigator.vibrate?.(60);
      }
      if (phase === 'fallen' && !isDone && state.time - state.fallenAt > (state.cat && state.cat.phase !== 'watching' ? OVER_AFTER_CAT : OVER_AFTER)) {
        isDone = true;
        setIsOver(true);
      }
    };
    const draw = (now: number) => {
      // Another tab, or a phone put down: the tower waits.
      const seconds = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      scale.current = place.radius / RADIUS;
      const far = (ARROW_SPEED / scale.current) * seconds * (arrows.current.has('Shift') ? CAREFUL : 1);
      arrows.current.forEach((key) => { if (ARROWS[key]) carry(state, ARROWS[key][0] * far, ARROWS[key][1] * far); });
      advance(state, seconds);
      follow();
      // Once the view has climbed, what is under the edge of the bar is behind it.
      host.toggleAttribute('data-climbed', state.lift > 0.5);
      stage.draw(state);
      if (sat.current && guest.cat) drawCat(sat.current, guest.cat, state, place, scale.current);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      stage.destroy();
    };
  }, [guest, game]);

  useEffect(() => {
    const { current: element } = dialog;
    let turned = 0;
    // React listens to the wheel without a say in what the page does with it: it would scroll behind.
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      turned += event.deltaY * (event.deltaMode ? 40 : 1);
      if (Math.abs(turned) < NOTCH || !tower.current) return;
      tilt(tower.current, Math.sign(turned) * NUDGE);
      turned = 0;
    };
    element?.addEventListener('wheel', onWheel, { passive: false });
    return () => element?.removeEventListener('wheel', onWheel);
  }, []);

  const again = useCallback(() => {
    setGame((played) => played + 1);
    dialog.current?.focus();
  }, []);
  const lay = (way: 1 | -1 = 1) => { if (tower.current) turn(tower.current, way); };
  const isButton = (target: EventTarget) => target instanceof Element && target.closest('button') !== null;
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Shift' || ARROWS[event.key]) {
      arrows.current.add(event.key);
      event.preventDefault();
    } else if (event.key.toLowerCase() === 'r' && !event.ctrlKey && !event.metaKey) lay(event.shiftKey ? -1 : 1);
    else if ((event.key === ' ' || event.key === 'Enter') && !isButton(event.target)) {
      event.preventDefault();
      if (!event.repeat && tower.current) letGo(tower.current);
    }
  };
  const onPointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    if (isButton(event.target)) return;
    // Another finger, or the other button of the mouse.
    if (grip.current || event.button === 2) {
      lay();
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    grip.current = {
      pointer: event.pointerId, x: event.clientX, y: event.clientY, since: performance.now(), die: tower.current?.held?.id, gone: 0,
    };
  };
  const onPointerMove = (event: PointerEvent) => {
    const { current: held } = grip;
    if (!held || held.pointer !== event.pointerId || !tower.current) return;
    if (event.button === 2 && event.buttons > 1) lay();
    const [dx, dy] = [event.clientX - held.x, event.clientY - held.y];
    // It has let go already, or its die was taken from it: the next one waits for another finger.
    if (held.die === tower.current.held?.id) {
      carry(tower.current, dx / scale.current, dy / scale.current);
      held.gone += Math.hypot(dx, dy);
    }
    [held.x, held.y] = [event.clientX, event.clientY];
  };
  const onPointerUp = (event: PointerEvent) => {
    const { current: held } = grip;
    if (!held || held.pointer !== event.pointerId) return;
    grip.current = null;
    if (!tower.current || held.die !== tower.current.held?.id) return;
    if (held.gone >= STILL) letGo(tower.current);
    else if (performance.now() - held.since < BRIEF) lay();
  };
  const told = () => {
    if (isRecord) return t('raceNewRecord');
    return best.current ? t('towerRecord', { count: best.current, who: record?.who || guest.who }) : '';
  };

  return createPortal(
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the die is carried from anywhere on the page
    <dialog
      ref={dialog}
      className="tower"
      aria-label={t('towerTitle')}
      tabIndex={-1}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onKeyDown={onKeyDown}
      onKeyUp={(event) => arrows.current.delete(event.key)}
      onBlur={() => arrows.current.clear()}
      onContextMenu={(event) => event.preventDefault()}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { grip.current = null; }}
    >
      <div ref={table} className="tower-table" role="img" aria-label={t('towerScene')} />
      {guest.cat && <canvas ref={sat} className="tower-cat" aria-hidden="true" />}
      <div className="dice-manual-tools">
        <p role="status" className={count ? 'visually-hidden' : undefined}>{count ? [t('towerCount', { count }), told()].filter(Boolean).join('. ') : t(isTouch ? 'towerHintTouch' : 'towerHint')}</p>
        {count > 0 && <Score count={count} best={best.current} isRecord={isRecord} />}
        {isOver
          // eslint-disable-next-line jsx-a11y/no-autofocus -- the only thing left to do
          ? <button type="button" autoFocus onClick={again}>{t('racePlayAgain')}</button>
          : (
            <button
              type="button"
              className="tower-turn"
              aria-label={t('towerTurn')}
              title={`${t('towerTurn')} (R)`}
              // While a finger carries the die, another one gives no click. From the keyboard, there is only a click.
              onPointerDown={() => lay()}
              onClick={(event) => { if (!event.detail) lay(); }}
            >
              <Icon name="redo" />
            </button>
          )}
        <button type="button" onClick={onClose}>{t('raceStop')}</button>
      </div>
    </dialog>,
    document.body,
  );
}
