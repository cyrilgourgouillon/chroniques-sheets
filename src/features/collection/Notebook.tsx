import { useMemo, useState } from 'react';
import {
  Campfire, DAY_SIGHTS, Halt, NIGHT_SIGHTS, PixelPicture, readLook, sitting, stillOf, type DaySight, type NightSight,
} from '@/features/appearance';
import {
  DEFAULT_DICE_SET, DICE_SET_FIELD, DICE_SETS, SetPhoto,
} from '@/features/dice';
import { useArmedAction } from '@/shared/hooks/useArmedAction';
import { t, useLanguage } from '@/shared/i18n';
import { useEditing } from '@/shared/sheet/editing';
import { useSheet } from '@/shared/sheet/SheetContext';
import Icon from '@/shared/ui/common/Icon';
import Modal from '@/shared/ui/common/Modal';
import {
  EVENT_KEEPSAKES, FINDS, forgetCollection, SIGHT_KEEPSAKES, useCat, useCollection, WORD_KEEPSAKES, type EventKeepsake, type Keepsake, type Memories, type Memory, type SightKeepsake, type WordKeepsake,
} from './model';
import { SECRET_CLUES } from './model/clues';
import { IVY_KEEPSAKE_ICON, KEEPSAKE_ICONS } from './pixels/keepsakeIcons';

const SIGHT_NAMES = {
  shootingStars: 'cardShootingStars', fullMoon: 'cardFullMoon', northernLights: 'cardNorthernLights', dragon: 'cardDragon', crow: 'cardCrow', butterfly: 'cardButterfly',
} as const;
const EVENT_TEXTS = {
  jail: ['eventJail', 'eventJailStory'],
  moth: ['eventMoth', 'eventMothStory'],
  box: ['eventBox', 'eventBoxStory'],
  visit: ['eventVisit', 'eventVisitStory'],
  hamster: ['eventHamster', 'eventHamsterStory'],
  lostEye: ['eventLostEye', 'eventLostEyeStory'],
  marshmallow: ['eventMarshmallow', 'eventMarshmallowStory'],
  grave: ['eventGrave', 'eventGraveStory'],
  race: ['eventRace', 'eventRaceStory'],
  credits: ['eventCredits', 'eventCreditsStory'],
} as const;
const WORD_NAMES = {
  meow: 'wordMeow', abracadabra: 'wordAbracadabra', tavern: 'wordTavern', mimic: 'wordMimic', cheat: 'wordCheat', dracarys: 'wordDracarys', nox: 'wordNox', mellon: 'wordMellon', yeepee: 'wordYeepee', answer: 'wordAnswer', dog: 'wordDog',
} as const;

const isNightSight = (sight: SightKeepsake): sight is NightSight => NIGHT_SIGHTS.some((night) => night === sight);

/** What was found, in the order it was, then what is still to be. */
function byDiscovery<Kind extends Keepsake>(keepsakes: readonly Kind[], memories: Memories) {
  const momentOf = (keepsake: Kind) => Date.parse(memories[keepsake]?.on ?? '') || Infinity;
  return [...keepsakes].sort((one, other) => (momentOf(one) === momentOf(other) ? 0 : momentOf(one) - momentOf(other)));
}

/** A clue for something that has yet to be found. */
function Unknown({ hint }: { hint: string }) {
  return (
    <p>
      <i aria-hidden="true">?</i>
      <span className="visually-hidden">{t('notFoundYet')}</span>
      <small>{hint}</small>
    </p>
  );
}

function Count({ found, total }: { found: number; total: number }) {
  return <small aria-label={t('foundSoFar', { count: found, total })}>{`${found} / ${total}`}</small>;
}

/** `12 mars 2026, avec Isolde` */
function useWhen() {
  const language = useLanguage();
  return ({ on, who }: Memory) => {
    const date = new Date(on).toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' });
    return who ? t('seenWith', { date, who }) : date;
  };
}

function Sights({ onReplay }: { onReplay: (sight: SightKeepsake) => void }) {
  const { data } = useSheet();
  const { memories } = useCollection();
  const cat = useCat();
  const { edit } = useEditing();
  const when = useWhen();
  const look = useMemo(() => readLook(data), [data]);
  const pictures = useMemo(() => Object.fromEntries(SIGHT_KEEPSAKES.filter((sight) => memories[sight]).map((sight) => [sight, stillOf(look, sight)])), [look, memories]);
  return (
    <ul className="postcards">
      {byDiscovery(SIGHT_KEEPSAKES, memories).map((sight) => {
        const memory = memories[sight];
        return (
          <li key={sight}>
            {memory ? (
              <button type="button" onClick={() => onReplay(sight)}>
                <PixelPicture picture={pictures[sight]} />
                <b>{t(SIGHT_NAMES[sight])}</b>
                <small>{when(memory)}</small>
              </button>
            ) : <Unknown hint={t(isNightSight(sight) ? 'cardByNight' : 'cardByDay')} />}
          </li>
        );
      })}
      <li>
        {cat ? (
          <button type="button" onClick={() => edit({ kind: 'cat' })}>
            <span className="postcard-cat"><PixelPicture picture={sitting(cat)} /></span>
            <b>{cat.name || t('theCat')}</b>
            <small>{memories.cat ? when(memories.cat) : t('meetCat')}</small>
          </button>
        ) : <Unknown hint={t('cardCat')} />}
      </li>
    </ul>
  );
}

function Dice() {
  const { found } = useCollection();
  return (
    <ul className="notebook-dice">
      {[...FINDS].sort((one, other) => Number(found.includes(other.set)) - Number(found.includes(one.set))).map(({ set, storyKey, riddleKey }) => {
        const isFound = found.includes(set);
        const name = DICE_SETS.find(({ id }) => id === set);
        return (
          <li key={set} data-missing={!isFound || undefined}>
            {isFound ? <SetPhoto set={set} /> : <i className="notebook-unknown" aria-hidden="true">?</i>}
            <div>
              {isFound && name && <b>{t(name.nameKey)}</b>}
              <p>{t(isFound ? storyKey : riddleKey)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** A drawing for a discovered secret, a clue for a hidden one. */
function SecretTiles<Kind extends WordKeepsake | EventKeepsake>({ keepsakes, nameOf, storyOf }: { keepsakes: readonly Kind[]; nameOf: (keepsake: Kind) => string; storyOf?: (keepsake: Kind) => string }) {
  const { hasCat, memories } = useCollection();
  const language = useLanguage();
  const when = useWhen();
  return (
    <ul className="postcards postcards--secrets">
      {byDiscovery(keepsakes, memories).map((keepsake) => {
        const memory = memories[keepsake];
        const showIvy = keepsake === 'meow' && !hasCat;
        return (
          <li key={keepsake}>
            {memory ? (
              <div>
                <span className="postcard-icon"><PixelPicture picture={showIvy ? IVY_KEEPSAKE_ICON : KEEPSAKE_ICONS[keepsake]} /></span>
                <b>{showIvy ? t('wordMeowHidden') : nameOf(keepsake)}</b>
                {storyOf && <span>{storyOf(keepsake)}</span>}
                <small>{when(memory)}</small>
              </div>
            ) : <Unknown hint={SECRET_CLUES[keepsake][language]} />}
          </li>
        );
      })}
    </ul>
  );
}

function Secrets() {
  const { memories, race } = useCollection();
  const [wordsLeft, eventsLeft] = [WORD_KEEPSAKES, EVENT_KEEPSAKES].map((keepsakes) => keepsakes.filter((keepsake) => !memories[keepsake]).length);
  const storyOf = (event: EventKeepsake) => {
    const story = t(EVENT_TEXTS[event][1]);
    return event === 'race' && race ? `${story} ${t('raceRecord', { count: race.metres, who: race.who || t('unnamed') })}` : story;
  };
  return (
    <>
      <p className="hint">{wordsLeft ? t(wordsLeft === 1 ? 'oneWordLeft' : 'wordsLeft', { count: wordsLeft }) : t('noWordLeft')}</p>
      <SecretTiles keepsakes={WORD_KEEPSAKES} nameOf={(word) => t(WORD_NAMES[word])} />
      <p className="hint">{eventsLeft ? t(eventsLeft === 1 ? 'oneEventLeft' : 'eventsLeft', { count: eventsLeft }) : t('noEventLeft')}</p>
      <SecretTiles keepsakes={EVENT_KEEPSAKES} nameOf={(event) => t(EVENT_TEXTS[event][0])} storyOf={storyOf} />
    </>
  );
}

function Replay({ sight, onBack }: { sight: SightKeepsake; onBack: () => void }) {
  const { data } = useSheet();
  const cat = useCat();
  const { memories } = useCollection();
  const when = useWhen();
  const memory = memories[sight];
  return (
    <div className="notebook-replay">
      <button type="button" className="quiet" onClick={onBack}>
        <Icon name="back" />
        {t('backToNotebook')}
      </button>
      {isNightSight(sight) ? <Campfire data={data} cat={cat} sight={sight} /> : <Halt data={data} cat={cat} bites={0} sight={DAY_SIGHTS.find((day): day is DaySight => day === sight)} />}
      <h3>{t(SIGHT_NAMES[sight])}</h3>
      {memory && <p>{when(memory)}</p>}
    </div>
  );
}

/** What was found so far, and the place kept for the rest. It does not exist before the first find. */
export default function Notebook({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [replayed, setReplayed] = useState<SightKeepsake | null>(null);
  const { update } = useSheet();
  const { armed, trigger, disarm } = useArmedAction(() => {
    forgetCollection();
    update(DICE_SET_FIELD, DEFAULT_DICE_SET);
    setReplayed(null);
    onClose();
  });
  const { found, hasCat, memories } = useCollection();
  const seen = (keepsakes: readonly Keepsake[]) => keepsakes.filter((keepsake) => memories[keepsake]).length;
  const close = () => {
    disarm();
    setReplayed(null);
    onClose();
  };
  return (
    <Modal isOpen={isOpen} onClose={close} title={t('notebook')} className="app-modal--notebook">
      {isOpen && (replayed ? <Replay sight={replayed} onBack={() => setReplayed(null)} /> : (
        <>
          <section>
            <h3>
              {t('notebookSights')}
              <Count found={seen(SIGHT_KEEPSAKES) + Number(hasCat)} total={SIGHT_KEEPSAKES.length + 1} />
            </h3>
            <Sights onReplay={setReplayed} />
          </section>
          <section>
            <h3>
              {t('notebookDice')}
              <Count found={found.length} total={FINDS.length} />
            </h3>
            <Dice />
          </section>
          <section>
            <h3>
              {t('notebookSecrets')}
              <Count found={seen([...WORD_KEEPSAKES, ...EVENT_KEEPSAKES])} total={WORD_KEEPSAKES.length + EVENT_KEEPSAKES.length} />
            </h3>
            <Secrets />
          </section>
          <div className="notebook-reset dice-sets-actions">
            <button type="button" className="quiet" data-armed={armed || undefined} onClick={trigger} onBlur={disarm}>{t(armed ? 'confirmForgetCollection' : 'forgetNotebook')}</button>
          </div>
        </>
      ))}
    </Modal>
  );
}
