import {
  useEffect, useMemo, useRef, useState,
} from 'react';
import { MovingPicture, PACE_MS } from '@/features/appearance';
import {
  clueAt, RAREST_SET, useCat, useCollection, type WordKeepsake,
} from '@/features/collection';
import { DieShape, diceSetOf, ShownThrow } from '@/features/dice';
import { t, useLanguage } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { prefersStillness } from '@chroniques/dice-3d/graphics';
import {
  insultFor, RITUAL, RUMOURS, tellsRitual,
} from './model';
import { drawBard } from './pixels/bard';
import { DOOR_OPEN, drawDoor } from './pixels/door';
import { DOG_SITS, drawGarden, FETCH_LASTS } from './pixels/garden';
import { drawMachine, MACHINE_ANSWERS, MACHINE_ENDS } from './pixels/machine';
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
  const isDone = useCollection().memories.ritual !== undefined;
  const [turn, setTurn] = useState(() => { visits += 1; return visits; });
  const rumour = tellsRitual('tavern', turn, isDone) ? RITUAL.tavern : RUMOURS[turn % RUMOURS.length];
  return (
    <>
      <MovingPicture className="secret-scene" label={t('secretTavernScene')} draw={drawTavern} stillAt={3} />
      <p role="status">{t('secretRumour', { rumour: rumour[language] })}</p>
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

/** A real d20 lands on its 20, and does not stay there. */
function Cheat() {
  const { data } = useSheet();
  const [isCaught, setIsCaught] = useState(prefersStillness);
  return (
    <>
      {isCaught ? (
        <div className="secret-die" aria-hidden="true">
          <DieShape sides={20} facets />
          <b>1</b>
        </div>
      ) : <ShownThrow set={diceSetOf(data)} title={t('secretCheatRoll')} caught={t('secretCheatCaught')} onEnd={() => setIsCaught(true)} />}
      <p role="status">{t(isCaught ? 'secretCheatCaught' : 'secretCheat')}</p>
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
  const { memories, found } = useCollection();
  const isDone = memories.ritual !== undefined;
  // The door itself is found in the meantime: the clue does not change under the eyes of the player.
  const [clue] = useState(() => {
    visits += 1;
    return tellsRitual('door', visits, isDone) ? RITUAL.door : clueAt({ ...memories, mellon: { on: '', who: '' } }, visits);
  });
  return (
    <>
      <MovingPicture className="secret-scene" label={t('secretDoor')} draw={drawDoor} stillAt={DOOR_OPEN} />
      <p role="status">{clue ? clue[language] : t(isDone && found.includes(RAREST_SET) ? 'secretNothingLeft' : 'secretOneLeft')}</p>
    </>
  );
}

/** The machine takes its time, then answers. */
function Answer() {
  const [isTold, setIsTold] = useState(prefersStillness);
  useEffect(() => {
    if (isTold) return undefined;
    const timer = window.setTimeout(() => setIsTold(true), MACHINE_ANSWERS * PACE_MS);
    return () => window.clearTimeout(timer);
  }, [isTold]);
  const label = t(isTold ? 'secretAnswer' : 'secretAnswerSoon');
  return (
    <>
      <MovingPicture className="secret-scene" label={label} draw={drawMachine} stillAt={MACHINE_ANSWERS + 20} endsAt={MACHINE_ENDS} />
      <p role="status">{label}</p>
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

/** The more one asks, the worse it gets. */
function Insult() {
  const { data } = useSheet();
  const language = useLanguage();
  const [turn, setTurn] = useState(() => { visits += 1; return visits; });
  return (
    <>
      {/* Each verse is sung from its first note. */}
      <MovingPicture key={turn} className="secret-scene" label={t('secretBard')} draw={drawBard} stillAt={6} />
      <p role="status">{t('secretInsult', { insult: insultFor(data, turn)[language] })}</p>
      <button type="button" className="quiet" onClick={() => { visits += 1; setTurn(visits); }}>{t('secretAnotherInsult')}</button>
    </>
  );
}

const STAGES: Partial<Record<WordKeepsake, () => React.ReactNode>> = {
  meow: Meow, tavern: Tavern, mimic: Mimic, cheat: Cheat, dracarys: Dracarys, mellon: Mellon, answer: Answer, dog: Dog, insult: Insult,
};

/** The words that play in the search itself. The others play on the page. */
export const hasStage = (word: WordKeepsake) => word in STAGES;

export default function SecretStage({ word }: { word: WordKeepsake }) {
  const Stage = STAGES[word];
  return Stage ? <section className="secret-stage"><Stage /></section> : null;
}
