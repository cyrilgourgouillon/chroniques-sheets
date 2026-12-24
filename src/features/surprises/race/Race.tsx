import {
  useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { readLook } from '@/features/appearance';
import {
  recordRace, remember, useCat, useCollection,
} from '@/features/collection';
import {
  checkRequest, diceColorOf, diceSetOf, performRoll,
} from '@/features/dice/model';
import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import Icon from '@/shared/ui/common/Icon';
import {
  CHALLENGES, outcomeOf, testOf, type Outcome,
} from './challenges';
import {
  advance, createRace, difficultyOf, metresOf, press, release, settle, type Race as RaceState,
} from './engine';
import { createStage, type Throw } from './stage';
import { VIEW_HEIGHT } from './scenery';
import './Race.css';

const [WIDE, NARROW] = [240, 190];
const LARGEST = 900;
/** In seconds: the die spins, then leaves the time to read what it says. */
const [SPINS_FOR, READ_FOR, READ_AGAIN_FOR] = [0.95, 1.7, 1];
/** The big die goes over, and rolls out of sight. */
const FALLS_FOR = 1.9;
const JUMP_KEYS = [' ', 'ArrowUp', 'Enter'];

interface Words {
  title?: string;
  text: string;
  tone?: 'good' | 'bad';
}

interface Trial extends Throw {
  outcome: Outcome;
  title: string;
  text: string;
}

/** Whole pixels of the screen for each one of the drawing. */
function scaleFor(width: number) {
  const { innerWidth, innerHeight, devicePixelRatio } = window;
  const room = Math.min(Math.min(LARGEST, innerWidth - 24) / width, (innerHeight - 110) / VIEW_HEIGHT);
  return Math.max(1, Math.floor(room * devicePixelRatio)) / devicePixelRatio;
}

/** Rolls for what was touched. The dice are real, and nobody else hears of them: neither the sheet nor its session. */
function tryFor(race: RaceState, data: Parameters<typeof testOf>[1]): Trial | null {
  const foe = race.touched;
  if (!foe) return null;
  const { label, bonus } = testOf(foe.name, data);
  const difficulty = difficultyOf(race);
  const { dice: [{ value: natural }], total } = performRoll(checkRequest(label, bonus));
  const outcome = outcomeOf({
    natural, total, difficulty, rerolls: race.rerolls,
  });
  const { passedKey, failedKey } = CHALLENGES[foe.name];
  const texts: Record<Outcome, string> = {
    triumph: t('raceTriumph'), saved: t(passedKey), again: t('raceAgain'), caught: t(natural === 1 ? 'raceFumble' : failedKey),
  };
  return {
    age: 0, isLanded: false, natural, bonus, total, isGood: outcome === 'saved' || outcome === 'triumph', outcome, title: t('raceTest', { test: label, difficulty }), text: texts[outcome],
  };
}

/** Run, you fools: a d20 as large as the corridor rolls behind. One key to jump, and the sheet for the rest. */
export default function Race({ from = 0, onClose }: { from?: number; onClose: () => void }) {
  const { data } = useSheet();
  const cat = useCat();
  const { race: record } = useCollection();
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width] = useState(() => (window.innerWidth < 600 ? NARROW : WIDE));
  const [scale, setScale] = useState(() => scaleFor(width));
  const race = useRef<RaceState | null>(null);
  const trial = useRef<Trial | null>(null);
  const [run, setRun] = useState(0);
  const [words, setWords] = useState<Words | null>(null);
  const [result, setResult] = useState<{ metres: number; isRecord: boolean } | null>(null);
  const who = fieldText(data.nom_personnage).trim() || t('unnamed');
  // The sheet does not change during a race: neither the runner nor the bonuses are read again.
  const [guest] = useState(() => ({ data, cat, who }));
  const best = useRef(record?.metres ?? 0);

  useEffect(() => {
    dialog.current?.showModal();
    // Otherwise the cross would take the first jump for itself.
    dialog.current?.focus();
  }, []);
  useEffect(() => remember('race', guest.who), [guest]);
  useEffect(() => {
    const fit = () => setScale(scaleFor(width));
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [width]);

  useEffect(() => {
    if (!canvas.current || !dialog.current) return undefined;
    const stage = createStage(canvas.current, {
      width, look: readLook(guest.data), cat: guest.cat, set: diceSetOf(guest.data), accent: getComputedStyle(dialog.current).getPropertyValue('--stone').trim(), d20: diceColorOf(guest.data, diceSetOf(guest.data)),
    });
    const course = createRace(width, Math.floor(Date.now() % 0x7fffffff) + run, from);
    race.current = course;
    trial.current = null;
    setResult(null);
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    setWords({ text: t(isTouch ? 'raceHintTouch' : 'raceHint') });
    let isHintShown = true;
    let isOver = false;
    let last = performance.now();
    let frame = 0;

    const follow = (seconds: number) => {
      if (isHintShown && (course.hasJumped || course.phase !== 'running')) {
        isHintShown = false;
        setWords(null);
      }
      if (course.phase === 'rolling' && !trial.current) {
        navigator.vibrate?.(60);
        trial.current = tryFor(course, guest.data);
        if (trial.current) setWords({ title: trial.current.title, text: '' });
      }
      const { current } = trial;
      if (current) {
        current.age += seconds;
        if (!current.isLanded && current.age > SPINS_FOR) {
          current.isLanded = true;
          setWords({ title: current.title, text: current.text, tone: current.isGood ? 'good' : 'bad' });
        }
        if (current.isLanded && current.age > SPINS_FOR + (current.outcome === 'again' ? READ_AGAIN_FOR : READ_FOR)) {
          trial.current = null;
          setWords(null);
          // The lucky die is spent, and the same foe asks again.
          if (current.outcome === 'again') course.rerolls -= 1;
          else settle(course, current.outcome);
        }
      }
      if (course.phase === 'fallen' && !isOver && course.time - course.fallenAt > FALLS_FOR) {
        isOver = true;
        const metres = metresOf(course);
        // A race that did not start at the beginning proves nothing.
        const isRecord = !from && metres > best.current;
        if (isRecord) {
          best.current = metres;
          recordRace(metres, guest.who);
        }
        setResult({ metres, isRecord });
      }
    };
    const draw = (now: number) => {
      // Another tab, or a phone put down: the race waits.
      const seconds = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      advance(course, seconds);
      follow(seconds);
      stage.draw(course, { best: best.current, thrown: trial.current, isOver });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [guest, width, run, from]);

  const again = useCallback(() => {
    setRun((count) => count + 1);
    dialog.current?.focus();
  }, []);
  const isButton = (target: EventTarget) => target instanceof Element && target.closest('button') !== null;
  const jump = () => { if (race.current) press(race.current); };
  const land = () => { if (race.current) release(race.current); };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!JUMP_KEYS.includes(event.key) || isButton(event.target)) return;
    event.preventDefault();
    if (!event.repeat) jump();
  };
  const onPointerDown = (event: PointerEvent) => { if (!isButton(event.target)) jump(); };

  return createPortal(
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the whole window is the only button of the game
    <dialog
      ref={dialog}
      className="race"
      aria-label={t('raceTitle')}
      tabIndex={-1}
      style={{ '--race-width': `${width * scale}px`, '--race-height': `${VIEW_HEIGHT * scale}px`, '--pixel': `${scale}px` } as CSSProperties}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onKeyDown={onKeyDown}
      onKeyUp={land}
      onPointerDown={onPointerDown}
      onPointerUp={land}
      onPointerCancel={land}
    >
      <button type="button" className="race-close" aria-label={t('closeWindow')} onClick={onClose}><Icon name="close" /></button>
      <div role="img" aria-label={t('raceScene', { name: guest.who })}><canvas ref={canvas} /></div>
      {words?.title && !result && <p className="race-test">{words.title}</p>}
      <div className="race-words" role="status" data-tone={words?.tone}>{!result && words?.text && <p>{words.text}</p>}</div>
      {result && (
        <div className="race-over">
          <p>
            <b className="visually-hidden">{t('raceMetres', { count: result.metres })}</b>
            <span>{result.isRecord ? t('raceNewRecord') : t('raceRecord', { count: best.current, who: record?.who || guest.who })}</span>
          </p>
          {/* eslint-disable-next-line jsx-a11y/no-autofocus -- the only thing left to do */}
          <button type="button" autoFocus onClick={again}>{t('racePlayAgain')}</button>
          <button type="button" onClick={onClose}>{t('raceStop')}</button>
        </div>
      )}
    </dialog>,
    document.body,
  );
}
