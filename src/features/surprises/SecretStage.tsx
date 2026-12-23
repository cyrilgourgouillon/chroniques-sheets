import {
  useEffect, useMemo, useRef, useState,
} from 'react';
import { MovingPicture } from '@/features/appearance';
import {
  clueAt, useCat, useCollection, type WordKeepsake,
} from '@/features/collection';
import { DieShape } from '@/features/dice';
import { t, useLanguage } from '@/shared/i18n';
import { prefersStillness } from '@/shared/utils/stillness';
import { RUMOURS } from './model';
import { DOOR_OPEN, drawDoor } from './pixels/door';
import { DOG_SITS, drawGarden, FETCH_LASTS } from './pixels/garden';
import { drawMimic } from './pixels/mimic';
import { drawTavern } from './pixels/tavern';
import { drawTower, TOWER_ENDS } from './pixels/tower';
import { CURLED_UP, drawWall } from './pixels/wall';
import './Secrets.css';

/** Each visit opens on another one. The dice alone draw random numbers. */
let visits = Math.floor(Date.now() / 60_000);

function Meow() {
  const cat = useCat();
  const draw = useMemo(() => (tick: number) => drawWall(cat, tick), [cat]);
  const label = cat ? t('secretMeow', { name: cat.name || t('theCat') }) : t('secretMeowShy');
  return (
    <>
      <MovingPicture className="secret-scene" label={label} draw={draw} stillAt={cat ? CURLED_UP : 30} />
      <p role="status">{label}</p>
    </>
  );
}

function Tavern() {
  const language = useLanguage();
  const [turn, setTurn] = useState(() => { visits += 1; return visits; });
  return (
    <>
      <MovingPicture className="secret-scene" label={t('secretTavernScene')} draw={drawTavern} stillAt={3} />
      <p role="status">{t('secretRumour', { rumour: RUMOURS[turn % RUMOURS.length][language] })}</p>
      <button type="button" className="quiet" onClick={() => { visits += 1; setTurn(visits); }}>{t('secretAnotherRumour')}</button>
    </>
  );
}

function Mimic() {
  const [isOpened, setIsOpened] = useState(false);
  const draw = useMemo(() => {
    let openedAt: number | null = null;
    return (tick: number) => {
      if (isOpened) openedAt ??= tick;
      return drawMimic(tick, openedAt === null ? null : tick - openedAt);
    };
  }, [isOpened]);
  return (
    <>
      <MovingPicture className="secret-scene" label={t(isOpened ? 'secretMimicBites' : 'secretChest')} draw={draw} stillAt={isOpened ? 2 : 0} />
      <p role="status">{t(isOpened ? 'secretMimicBites' : 'secretChest')}</p>
      {!isOpened && <button type="button" className="secret-act" onClick={() => setIsOpened(true)}>{t('secretOpenChest')}</button>}
    </>
  );
}

const CAUGHT_MS = 1500;
const ROLLED_MS = 2300;

/** The die is laid on its 20, and does not stay there. */
function Cheat() {
  const [act, setAct] = useState<'laid' | 'caught' | 'rolled'>(() => (prefersStillness() ? 'rolled' : 'laid'));
  useEffect(() => {
    if (prefersStillness()) return undefined;
    const timers = [window.setTimeout(() => setAct('caught'), CAUGHT_MS), window.setTimeout(() => setAct('rolled'), ROLLED_MS)];
    return () => timers.forEach(window.clearTimeout);
  }, []);
  return (
    <>
      <div className="secret-die" data-act={act} aria-hidden="true">
        <DieShape sides={20} facets />
        <b>{act === 'rolled' ? 1 : 20}</b>
      </div>
      <p role="status">{t(act === 'rolled' ? 'secretCheatCaught' : 'secretCheat')}</p>
    </>
  );
}

function Dracarys() {
  return (
    <>
      <MovingPicture className="secret-scene" label={t('secretDracarys')} draw={drawTower} stillAt={50} endsAt={TOWER_ENDS} />
      <p role="status">{t('secretDracarys')}</p>
    </>
  );
}

/** Whoever says the word is a friend: friends deserve a clue. */
function Mellon() {
  const language = useLanguage();
  const { memories } = useCollection();
  // The door itself is found in the meantime: the clue does not change under the eyes of the player.
  const [clue] = useState(() => { visits += 1; return clueAt({ ...memories, mellon: { on: '', who: '' } }, visits); });
  return (
    <>
      <MovingPicture className="secret-scene" label={t('secretDoor')} draw={drawDoor} stillAt={DOOR_OPEN} />
      <p role="status">{clue ? clue[language] : t('secretNothingLeft')}</p>
    </>
  );
}

function Answer() {
  return (
    <>
      <strong className="secret-answer" aria-hidden="true">42</strong>
      <p role="status">{t('secretAnswer')}</p>
    </>
  );
}

/** It never gets tired of it. */
function Dog() {
  const [throws, setThrows] = useState(0);
  /** There is only one ball: it has to bring it back first. */
  const isRunning = useRef(false);
  const draw = useMemo(() => {
    let thrownAt: number | null = null;
    return (tick: number) => {
      if (!throws) return drawGarden(tick, null);
      // One waits for it to be there, and seated.
      thrownAt ??= Math.max(tick, DOG_SITS);
      const since = prefersStillness() ? FETCH_LASTS : tick - thrownAt;
      isRunning.current = since < FETCH_LASTS;
      return drawGarden(tick, since);
    };
  }, [throws]);
  const label = t(throws ? 'secretDogFetches' : 'secretDog');
  return (
    <>
      <MovingPicture className="secret-scene" label={label} draw={draw} stillAt={DOG_SITS} />
      <p role="status">{label}</p>
      <button
        type="button"
        className="secret-act"
        onClick={() => { if (!isRunning.current) setThrows(throws + 1); }}
      >
        {t('secretThrowBall')}
      </button>
    </>
  );
}

const STAGES: Partial<Record<WordKeepsake, () => React.ReactNode>> = {
  meow: Meow, tavern: Tavern, mimic: Mimic, cheat: Cheat, dracarys: Dracarys, mellon: Mellon, answer: Answer, dog: Dog,
};

/** The words that play in the search itself. The others play on the page. */
export const hasStage = (word: WordKeepsake) => word in STAGES;

export default function SecretStage({ word }: { word: WordKeepsake }) {
  const Stage = STAGES[word];
  return Stage ? <section className="secret-stage"><Stage /></section> : null;
}
