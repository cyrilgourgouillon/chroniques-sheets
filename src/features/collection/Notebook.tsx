import {
  useEffect, useMemo, useRef, useState,
} from 'react';
import {
  Campfire, DAY_SIGHTS, Halt, NIGHT_SIGHTS, PixelPicture, readLook, sitting, stillOf, type DaySight, type NightSight,
} from '@/features/appearance';
import {
  DEFAULT_DICE_SET, DICE_SET_FIELD, DICE_SETS, SetPhoto, type DiceSetId,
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
import { DICE_PAGES, IVY_PAGE, MEMORY_PAGES } from './model/notebookPages';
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

type Discovery = { kind: 'memory'; id: Keepsake } | { kind: 'dice'; id: DiceSetId };
const discoveryId = ({ kind, id }: Discovery) => `notebook-${kind}-${id}`;
type OpenDiscovery = (discovery: Discovery) => void;

const isSight = (id: Keepsake): id is SightKeepsake => SIGHT_KEEPSAKES.some((sight) => sight === id);
const isEvent = (id: Keepsake): id is EventKeepsake => EVENT_KEEPSAKES.some((event) => event === id);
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

function Sights({ onOpen }: { onOpen: OpenDiscovery }) {
  const { data } = useSheet();
  const { memories } = useCollection();
  const cat = useCat();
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
              <button type="button" id={discoveryId({ kind: 'memory', id: sight })} onClick={() => onOpen({ kind: 'memory', id: sight })}>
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
          <button type="button" id={discoveryId({ kind: 'memory', id: 'cat' })} onClick={() => onOpen({ kind: 'memory', id: 'cat' })}>
            <span className="postcard-cat"><PixelPicture picture={sitting(cat)} /></span>
            <b>{cat.name || t('theCat')}</b>
            <small>{memories.cat ? when(memories.cat) : t('meetCat')}</small>
          </button>
        ) : <Unknown hint={t('cardCat')} />}
      </li>
    </ul>
  );
}

function Dice({ onOpen }: { onOpen: OpenDiscovery }) {
  const { found } = useCollection();
  return (
    <ul className="notebook-dice">
      {[...FINDS].sort((one, other) => Number(found.includes(other.set)) - Number(found.includes(one.set))).map(({ set, riddleKey }) => {
        const isFound = found.includes(set);
        const name = DICE_SETS.find(({ id }) => id === set);
        return (
          <li key={set} data-missing={!isFound || undefined}>
            {isFound && name ? (
              <button type="button" id={discoveryId({ kind: 'dice', id: set })} onClick={() => onOpen({ kind: 'dice', id: set })}>
                <SetPhoto set={set} />
                <b>{t(name.nameKey)}</b>
                <Icon name="notebook" />
              </button>
            ) : (
              <>
                <i className="notebook-unknown" aria-hidden="true">?</i>
                <p>{t(riddleKey)}</p>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** A drawing for a discovered secret, a clue for a hidden one. */
function SecretTiles<Kind extends WordKeepsake | EventKeepsake>({
  keepsakes, nameOf, storyOf, onOpen,
}: { keepsakes: readonly Kind[]; nameOf: (keepsake: Kind) => string; storyOf?: (keepsake: Kind) => string; onOpen: OpenDiscovery }) {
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
              <button type="button" id={discoveryId({ kind: 'memory', id: keepsake })} onClick={() => onOpen({ kind: 'memory', id: keepsake })}>
                <span className="postcard-icon"><PixelPicture picture={showIvy ? IVY_KEEPSAKE_ICON : KEEPSAKE_ICONS[keepsake]} /></span>
                <b>{showIvy ? t('wordMeowHidden') : nameOf(keepsake)}</b>
                {storyOf?.(keepsake) && <span>{storyOf(keepsake)}</span>}
                <small>{when(memory)}</small>
              </button>
            ) : <Unknown hint={SECRET_CLUES[keepsake][language]} />}
          </li>
        );
      })}
    </ul>
  );
}

function Secrets({ onOpen }: { onOpen: OpenDiscovery }) {
  const { memories, race } = useCollection();
  const [wordsLeft, eventsLeft] = [WORD_KEEPSAKES, EVENT_KEEPSAKES].map((keepsakes) => keepsakes.filter((keepsake) => !memories[keepsake]).length);
  const storyOf = (event: EventKeepsake) => (event === 'race' && race ? t('raceRecord', { count: race.metres, who: race.who || t('unnamed') }) : '');
  return (
    <>
      <p className="hint">{wordsLeft ? t(wordsLeft === 1 ? 'oneWordLeft' : 'wordsLeft', { count: wordsLeft }) : t('noWordLeft')}</p>
      <SecretTiles onOpen={onOpen} keepsakes={WORD_KEEPSAKES} nameOf={(word) => t(WORD_NAMES[word])} />
      <p className="hint">{eventsLeft ? t(eventsLeft === 1 ? 'oneEventLeft' : 'eventsLeft', { count: eventsLeft }) : t('noEventLeft')}</p>
      <SecretTiles onOpen={onOpen} keepsakes={EVENT_KEEPSAKES} nameOf={(event) => t(EVENT_TEXTS[event][0])} storyOf={storyOf} />
    </>
  );
}

function DiscoveryPage({ discovery, onBack }: { discovery: Discovery; onBack: () => void }) {
  const { data } = useSheet();
  const cat = useCat();
  const { memories, race } = useCollection();
  const { edit } = useEditing();
  const language = useLanguage();
  const when = useWhen();
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => { back.current?.focus(); }, []);

  let title: string;
  let illustration: React.ReactNode;
  let page: typeof IVY_PAGE;
  let memory: Memory | undefined;
  if (discovery.kind === 'dice') {
    const { id } = discovery;
    const set = DICE_SETS.find((candidate) => candidate.id === id);
    if (id === 'gems' || !set) return null;
    title = t(set.nameKey);
    illustration = <SetPhoto set={id} />;
    page = DICE_PAGES[id];
  } else {
    const { id } = discovery;
    memory = memories[id];
    page = MEMORY_PAGES[id];
    if (isSight(id)) {
      title = t(SIGHT_NAMES[id]);
      illustration = isNightSight(id) ? <Campfire data={data} cat={cat} sight={id} /> : <Halt data={data} cat={cat} bites={0} sight={DAY_SIGHTS.find((day): day is DaySight => day === id)} />;
    } else if (id === 'cat') {
      title = cat?.name || t('theCat');
      illustration = cat && <span className="postcard-cat"><PixelPicture picture={sitting(cat)} /></span>;
    } else {
      const showIvy = id === 'meow' && !cat;
      title = showIvy ? t('wordMeowHidden') : t(isEvent(id) ? EVENT_TEXTS[id][0] : WORD_NAMES[id]);
      illustration = <span className="postcard-icon"><PixelPicture picture={showIvy ? IVY_KEEPSAKE_ICON : KEEPSAKE_ICONS[id]} /></span>;
      if (showIvy) page = IVY_PAGE;
    }
  }

  return (
    <article className="notebook-replay notebook-discovery">
      <button ref={back} type="button" className="quiet" onClick={onBack}>
        <Icon name="back" />
        {t('backToNotebook')}
      </button>
      <div className="notebook-discovery-art">{illustration}</div>
      <h3>{title}</h3>
      {memory && <small className="notebook-discovery-date">{when(memory)}</small>}
      <div className="notebook-discovery-story">
        <h4>{t('discoveryPath')}</h4>
        <p>{page.discovery[language]}</p>
        {discovery.kind === 'dice' && <p>{t('discoveryByName', { name: title })}</p>}
        <h4>{t('discoveryEffect')}</h4>
        <p>{page.effect[language]}</p>
        {discovery.kind === 'dice' && <p>{t('discoveryDiceCosmetic')}</p>}
        {discovery.kind === 'memory' && discovery.id === 'race' && race && <p>{t('raceRecord', { count: race.metres, who: race.who || t('unnamed') })}</p>}
      </div>
      {discovery.kind === 'memory' && discovery.id === 'cat' && cat && <button type="button" className="quiet" onClick={() => { onBack(); edit({ kind: 'cat' }); }}>{t('meetCat')}</button>}
    </article>
  );
}

/** What was found so far, and the place kept for the rest. It does not exist before the first find. */
export default function Notebook({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [discovery, setDiscovery] = useState<Discovery | null>(null);
  const previous = useRef<string | null>(null);
  const open: OpenDiscovery = (next) => {
    previous.current = discoveryId(next);
    setDiscovery(next);
  };
  useEffect(() => {
    if (!discovery && isOpen && previous.current) {
      document.getElementById(previous.current)?.focus();
      previous.current = null;
    }
  }, [discovery, isOpen]);
  const { update } = useSheet();
  const { armed, trigger, disarm } = useArmedAction(() => {
    forgetCollection();
    update(DICE_SET_FIELD, DEFAULT_DICE_SET);
    setDiscovery(null);
    previous.current = null;
    onClose();
  });
  const { found, hasCat, memories } = useCollection();
  const seen = (keepsakes: readonly Keepsake[]) => keepsakes.filter((keepsake) => memories[keepsake]).length;
  const close = () => {
    disarm();
    setDiscovery(null);
    previous.current = null;
    onClose();
  };
  return (
    <Modal isOpen={isOpen} onClose={close} title={t('notebook')} className="app-modal--notebook">
      {isOpen && (discovery ? <DiscoveryPage discovery={discovery} onBack={() => setDiscovery(null)} /> : (
        <>
          <section>
            <h3>
              {t('notebookSights')}
              <Count found={seen(SIGHT_KEEPSAKES) + Number(hasCat)} total={SIGHT_KEEPSAKES.length + 1} />
            </h3>
            <Sights onOpen={open} />
          </section>
          <section>
            <h3>
              {t('notebookDice')}
              <Count found={found.length} total={FINDS.length} />
            </h3>
            <Dice onOpen={open} />
          </section>
          <section>
            <h3>
              {t('notebookSecrets')}
              <Count found={seen([...WORD_KEEPSAKES, ...EVENT_KEEPSAKES])} total={WORD_KEEPSAKES.length + EVENT_KEEPSAKES.length} />
            </h3>
            <Secrets onOpen={open} />
          </section>
          <div className="notebook-reset dice-sets-actions">
            <button type="button" className="quiet" data-armed={armed || undefined} onClick={trigger} onBlur={disarm}>{t(armed ? 'confirmForgetCollection' : 'forgetNotebook')}</button>
          </div>
        </>
      ))}
    </Modal>
  );
}
