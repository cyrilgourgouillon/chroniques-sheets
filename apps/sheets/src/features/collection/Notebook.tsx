import {
  useEffect, useMemo, useRef, useState,
} from 'react';
import {
  Campfire, DAY_SIGHTS, Halt, NIGHT_SIGHTS, PARTY_SIGHTS, PartyScene, PixelPicture, readLook, sitting, stillOf, type DaySight, type NightSight, type PartySight,
} from '@/features/appearance';
import {
  DEFAULT_DICE_SET, DICE_SET_FIELD, DICE_SETS, diceSetOf, hasRandomDice, SetPhoto, TriumphButton, type DiceSetId,
} from '@/features/dice';
import { useArmedAction } from '@/shared/hooks/useArmedAction';
import { t, useLanguage } from '@/shared/i18n';
import { readCompanions } from '@/shared/sheet/companions';
import { DEFAULT_THEME } from '@/shared/sheet/defaults';
import { useEditing } from '@/shared/sheet/editing';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import { isFoundTheme, themeFoundWith } from '@/shared/theme';
import Icon from '@/shared/ui/common/Icon';
import Modal from '@/shared/ui/common/Modal';
import { Switch } from '@/shared/ui/fields/Fields';
import {
  countFinds, EVENT_KEEPSAKES, FINDS, forgetCollection, markRead, RAREST_SET, showClues, SIGHT_KEEPSAKES, useCat, useCollection, WORD_KEEPSAKES, type Collection, type EventKeepsake, type Keepsake, type Memories, type Memory, type SightKeepsake, type WordKeepsake,
} from './model';
import { PARTY_CLUES, SECRET_CLUES } from './model/clues';
import { DICE_PAGES, IVY_PAGE, MEMORY_PAGES } from './model/notebookPages';
import { IVY_KEEPSAKE_ICON, KEEPSAKE_ICONS } from './pixels/keepsakeIcons';
import SealedSet from './SealedSet';

const SIGHT_NAMES = {
  shootingStars: 'cardShootingStars', fullMoon: 'cardFullMoon', northernLights: 'cardNorthernLights', bloodMoon: 'cardBloodMoon', dragon: 'cardDragon', crow: 'cardCrow', butterfly: 'cardButterfly', cube: 'cardCube', snow: 'cardSnow', bivouac: 'cardBivouac', village: 'cardVillage', dungeon: 'cardDungeon', peak: 'cardPeak', baths: 'cardBaths', totality: 'cardTotality',
} as const;
const EVENT_TEXTS = {
  jail: ['eventJail', 'eventJailStory'],
  moth: ['eventMoth', 'eventMothStory'],
  box: ['eventBox', 'eventBoxStory'],
  visit: ['eventVisit', 'eventVisitStory'],
  hamster: ['eventHamster', 'eventHamsterStory'],
  lostEye: ['eventLostEye', 'eventLostEyeStory'],
  marshmallow: ['eventMarshmallow', 'eventMarshmallowStory'],
  whelp: ['eventWhelp', 'eventWhelpStory'],
  nothing: ['eventNothing', 'eventNothingStory'],
  grave: ['eventGrave', 'eventGraveStory'],
  race: ['eventRace', 'eventRaceStory'],
  credits: ['eventCredits', 'eventCreditsStory'],
  code: ['eventCode', 'eventCodeStory'],
  everyDie: ['eventEveryDie', 'eventEveryDieStory'],
  tower: ['eventTower', 'eventTowerStory'],
  ritual: ['eventRitual', 'eventRitualStory'],
} as const;
const WORD_NAMES = {
  meow: 'wordMeow', abracadabra: 'wordAbracadabra', tavern: 'wordTavern', mimic: 'wordMimic', cheat: 'wordCheat', dracarys: 'wordDracarys', nox: 'wordNox', mellon: 'wordMellon', yeepee: 'wordYeepee', answer: 'wordAnswer', dog: 'wordDog', insult: 'wordInsult',
} as const;

/** Those that everybody has, all that can be found, then the rarest: as many as a d20 has sides. */
const DICE: readonly DiceSetId[] = [DEFAULT_DICE_SET, ...FINDS.map(({ set }) => set).filter((set) => set !== RAREST_SET), RAREST_SET];

type Discovery = { kind: 'memory'; id: Keepsake } | { kind: 'dice'; id: DiceSetId };
const discoveryId = ({ kind, id }: Discovery) => `notebook-${kind}-${id}`;
type OpenDiscovery = (discovery: Discovery) => void;

const isSight = (id: Keepsake): id is SightKeepsake => SIGHT_KEEPSAKES.some((sight) => sight === id);
const isEvent = (id: Keepsake): id is EventKeepsake => EVENT_KEEPSAKES.some((event) => event === id);
const isNightSight = (sight: SightKeepsake): sight is NightSight => NIGHT_SIGHTS.some((night) => night === sight);
const isPartySight = (sight: SightKeepsake): sight is PartySight => PARTY_SIGHTS.some((place) => place === sight);

/** What was found, in the order it was, then what is still to be. */
function byDiscovery<Kind extends Keepsake>(keepsakes: readonly Kind[], memories: Memories) {
  const momentOf = (keepsake: Kind) => Date.parse(memories[keepsake]?.on ?? '') || Infinity;
  return [...keepsakes].sort((one, other) => (momentOf(one) === momentOf(other) ? 0 : momentOf(one) - momentOf(other)));
}

/** The pages that can be read, in the order of the tiles: one leafs through them. */
function pagesOf({ found, hasCat, memories }: Collection): Discovery[] {
  const seen = <Kind extends Keepsake>(keepsakes: readonly Kind[]) => byDiscovery(keepsakes, memories)
    .filter((id) => memories[id])
    .map((id): Discovery => ({ kind: 'memory', id }));
  return [
    ...seen(SIGHT_KEEPSAKES),
    ...(hasCat ? [{ kind: 'memory', id: 'cat' } as const] : []),
    ...DICE.filter((set) => found.includes(set) || set === DEFAULT_DICE_SET).map((id): Discovery => ({ kind: 'dice', id })),
    ...seen(WORD_KEEPSAKES),
    ...seen(EVENT_KEEPSAKES),
  ];
}

/** Something that has yet to be found, with a clue for who wants them. */
function Unknown({ clue }: { clue: string }) {
  const { clues } = useCollection();
  return (
    <p data-silent={!clues || undefined}>
      <i aria-hidden="true">?</i>
      <span className="visually-hidden">{t('notFoundYet')}</span>
      {clues && <small>{clue}</small>}
    </p>
  );
}

function Count({ of: { found, total } }: { of: { found: number; total: number } }) {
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
  const language = useLanguage();
  const pictures = useMemo(() => {
    const [look, friends] = [readLook(data), readCompanions(data).map(readLook)];
    return Object.fromEntries(SIGHT_KEEPSAKES.filter((sight) => memories[sight]).map((sight) => [sight, stillOf(look, sight, friends)]));
  }, [data, memories]);
  const clueOf = (sight: SightKeepsake) => {
    if (isPartySight(sight)) return PARTY_CLUES[sight][language];
    return t(isNightSight(sight) ? 'cardByNight' : 'cardByDay');
  };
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
            ) : <Unknown clue={clueOf(sight)} />}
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
        ) : <Unknown clue={t('cardCat')} />}
      </li>
    </ul>
  );
}

/** The place of a set that has yet to be found. The rarest of them has its own. */
function MissingDice({ set, riddle }: { set: DiceSetId; riddle: string }) {
  const { clues } = useCollection();
  return (
    <>
      {set === RAREST_SET ? <SealedSet hasClues /> : (
        <>
          <i className="notebook-unknown" aria-hidden="true">?</i>
          {clues && <p>{riddle}</p>}
        </>
      )}
      {!clues && <span className="visually-hidden">{t('notFoundYet')}</span>}
    </>
  );
}

function Dice({ onOpen }: { onOpen: OpenDiscovery }) {
  const { found, clues, eclipse } = useCollection();
  /** Those of everybody, what was found, then what was not, and the hardest at the very end. */
  const rankOf = (set: DiceSetId) => {
    if (set === DEFAULT_DICE_SET) return 0;
    if (set === RAREST_SET) return 3;
    return found.includes(set) ? 1 : 2;
  };
  return (
    <ul className="notebook-dice" data-silent={!clues || undefined}>
      {[...DICE].sort((one, other) => rankOf(one) - rankOf(other)).map((set) => {
        const isFound = found.includes(set) || set === DEFAULT_DICE_SET;
        const find = FINDS.find((candidate) => candidate.set === set);
        const name = DICE_SETS.find(({ id }) => id === set);
        return (
          <li key={set} data-missing={!isFound || undefined} data-first={set === DEFAULT_DICE_SET || undefined} data-rare={set === RAREST_SET ? eclipse?.by ?? 'unseen' : undefined}>
            {isFound && name ? (
              <button type="button" id={discoveryId({ kind: 'dice', id: set })} onClick={() => onOpen({ kind: 'dice', id: set })}>
                <SetPhoto set={set} />
                <b>{t(name.nameKey)}</b>
                <Icon name="notebook" />
              </button>
            ) : find && <MissingDice set={set} riddle={t(find.riddleKey)} />}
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
            ) : <Unknown clue={SECRET_CLUES[keepsake][language]} />}
          </li>
        );
      })}
    </ul>
  );
}

/** What the small games have left behind, for those that keep a record. */
function useRecordOf() {
  const { race, tower } = useCollection();
  return (keepsake: string) => {
    if (keepsake === 'race' && race) return t('raceRecord', { count: race.metres, who: race.who || t('unnamed') });
    return keepsake === 'tower' && tower ? t('towerRecord', { count: tower.dice, who: tower.who || t('unnamed') }) : '';
  };
}

function Secrets({ onOpen }: { onOpen: OpenDiscovery }) {
  const { memories } = useCollection();
  const recordOf = useRecordOf();
  const [wordsLeft, eventsLeft] = [WORD_KEEPSAKES, EVENT_KEEPSAKES].map((keepsakes) => keepsakes.filter((keepsake) => !memories[keepsake]).length);
  return (
    <>
      <p className="hint">{`${wordsLeft ? t(wordsLeft === 1 ? 'oneWordLeft' : 'wordsLeft', { count: wordsLeft }) : t('noWordLeft')} ${t('wordsInsist')}`}</p>
      <SecretTiles onOpen={onOpen} keepsakes={WORD_KEEPSAKES} nameOf={(word) => t(WORD_NAMES[word])} />
      <p className="hint">{eventsLeft ? t(eventsLeft === 1 ? 'oneEventLeft' : 'eventsLeft', { count: eventsLeft }) : t('noEventLeft')}</p>
      <SecretTiles onOpen={onOpen} keepsakes={EVENT_KEEPSAKES} nameOf={(event) => t(EVENT_TEXTS[event][0])} storyOf={recordOf} />
    </>
  );
}

/** What is shown at the top of a page: a whole scene, the cat at home, dice, the rarest of them, or the drawing of a secret. */
type Plate = 'scene' | 'cat' | 'dice' | 'eclipse' | 'drawing';

function DiscoveryPage({ discovery, onOpen, onBack }: { discovery: Discovery; onOpen: OpenDiscovery; onBack: () => void }) {
  const { data, update } = useSheet();
  const cat = useCat();
  const collection = useCollection();
  const { memories, eclipse } = collection;
  const recordOf = useRecordOf();
  const party = useMemo(() => [data, ...readCompanions(data)], [data]);
  const { edit } = useEditing();
  const language = useLanguage();
  const when = useWhen();
  const back = useRef<HTMLButtonElement>(null);
  const id = discoveryId(discovery);
  const pages = pagesOf(collection);
  const position = pages.findIndex((page) => discoveryId(page) === id);
  useEffect(() => { back.current?.focus({ preventScroll: true }); }, []);
  // Each page is read from its top.
  useEffect(() => { back.current?.closest('.app-modal-body')?.scrollTo({ top: 0, behavior: 'instant' }); }, [id]);

  let title: string;
  let story = '';
  let plate: Plate;
  let illustration: React.ReactNode;
  let page: typeof IVY_PAGE;
  let memory: Memory | undefined;
  let telling = '';
  if (discovery.kind === 'dice') {
    const set = DICE_SETS.find((candidate) => candidate.id === discovery.id);
    const find = FINDS.find((candidate) => candidate.set === discovery.id);
    if (!set) return null;
    title = t(set.nameKey);
    story = t(find?.storyKey ?? 'gemStory');
    plate = 'dice';
    illustration = <SetPhoto set={discovery.id} />;
    page = DICE_PAGES[discovery.id];
    if (discovery.id === RAREST_SET) {
      plate = 'eclipse';
      if (eclipse) telling = t(eclipse.by === 'luck' ? 'eclipseByLuck' : 'eclipseByRitual', { when: when(eclipse) });
    }
  } else {
    const { id: keepsake } = discovery;
    memory = memories[keepsake];
    page = MEMORY_PAGES[keepsake];
    if (isSight(keepsake)) {
      title = t(SIGHT_NAMES[keepsake]);
      plate = 'scene';
      if (isPartySight(keepsake)) illustration = <PartyScene people={party} place={keepsake} cat={cat} />;
      else illustration = isNightSight(keepsake) ? <Campfire data={data} cat={cat} sight={keepsake} /> : <Halt data={data} cat={cat} bites={0} sight={DAY_SIGHTS.find((day): day is DaySight => day === keepsake)} />;
    } else if (keepsake === 'cat') {
      title = cat?.name || t('theCat');
      plate = 'cat';
      illustration = cat && <PixelPicture picture={sitting(cat)} />;
    } else {
      const showIvy = keepsake === 'meow' && !cat;
      title = showIvy ? t('wordMeowHidden') : t(isEvent(keepsake) ? EVENT_TEXTS[keepsake][0] : WORD_NAMES[keepsake]);
      story = isEvent(keepsake) ? t(EVENT_TEXTS[keepsake][1]) : '';
      plate = 'drawing';
      illustration = <PixelPicture picture={showIvy ? IVY_KEEPSAKE_ICON : KEEPSAKE_ICONS[keepsake]} />;
      if (showIvy) page = IVY_PAGE;
    }
  }
  const record = discovery.kind === 'memory' ? recordOf(discovery.id) : '';
  const isInHand = discovery.kind === 'dice' && !hasRandomDice(data) && diceSetOf(data) === discovery.id;
  const theme = discovery.kind === 'dice' ? themeFoundWith(discovery.id) : undefined;
  const turn = (step: number) => onOpen(pages[(position + step + pages.length) % pages.length]);

  return (
    <article className="discovery">
      <div className="discovery-nav">
        <button ref={back} type="button" className="quiet" onClick={onBack}>
          <Icon name="back" />
          {t('backToNotebook')}
        </button>
        {pages.length > 1 && (
          <div role="group" aria-label={t('turnPages')}>
            <button type="button" aria-label={t('previousPage')} title={t('previousPage')} onClick={() => turn(-1)}><Icon name="back" /></button>
            <span role="status">
              {`${position + 1} / ${pages.length}`}
              <span className="visually-hidden">{title}</span>
            </span>
            <button type="button" aria-label={t('nextPage')} title={t('nextPage')} onClick={() => turn(1)}><Icon name="back" /></button>
          </div>
        )}
      </div>
      <div key={id} className="discovery-page">
        <header className="discovery-plate" data-plate={plate} data-by={plate === 'eclipse' ? eclipse?.by : undefined}>
          <div className="discovery-picture">{illustration}</div>
          <h3>{title}</h3>
          {story && <p>{story}</p>}
          {(memory || telling) && <small>{memory ? when(memory) : telling}</small>}
        </header>
        <div className="discovery-spread">
          <div>
            <h4>{t('discoveryPath')}</h4>
            <p>{page.discovery[language]}</p>
          </div>
          <div>
            <h4>{t('discoveryEffect')}</h4>
            <p>{page.effect[language]}</p>
            {discovery.kind === 'dice' && <p>{t('discoveryDiceCosmetic')}</p>}
            {record && <p className="discovery-record">{record}</p>}
          </div>
        </div>
        {discovery.kind === 'dice' && (
          <div className="discovery-acts">
            <TriumphButton set={discovery.id} />
            {isInHand ? <p className="hint">{t('discoveryDiceInHand')}</p> : <button type="button" className="discovery-take" onClick={() => update(DICE_SET_FIELD, discovery.id)}>{t('diceTake')}</button>}
            {theme && (data.theme === theme.value
              ? <p className="hint">{t('themeWorn', { theme: t(theme.labelKey) })}</p>
              : <button type="button" className="triumph-button" onClick={() => update('theme', theme.value)}>{t('themeWear', { theme: t(theme.labelKey) })}</button>)}
          </div>
        )}
        {discovery.kind === 'memory' && discovery.id === 'cat' && cat && (
          <div className="discovery-acts"><button type="button" className="discovery-take" onClick={() => { onBack(); edit({ kind: 'cat' }); }}>{t('meetCat')}</button></div>
        )}
      </div>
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
  const { data, update } = useSheet();
  const { armed, trigger, disarm } = useArmedAction(() => {
    forgetCollection();
    update(DICE_SET_FIELD, DEFAULT_DICE_SET);
    if (isFoundTheme(fieldText(data.theme))) update('theme', DEFAULT_THEME);
    setDiscovery(null);
    previous.current = null;
    onClose();
  });
  const collection = useCollection();
  const finds = countFinds(collection);
  /** Even the rarest finds have a clue, for as long as one of them is missing. */
  const isMissingSome = Object.values(finds).some(({ found, total }) => found < total);
  useEffect(() => { if (isOpen) markRead(); }, [isOpen]);
  const close = () => {
    disarm();
    setDiscovery(null);
    previous.current = null;
    onClose();
  };
  return (
    <Modal isOpen={isOpen} onClose={close} title={t('notebook')} className="app-modal--notebook">
      {isOpen && (discovery ? <DiscoveryPage discovery={discovery} onOpen={open} onBack={() => setDiscovery(null)} /> : (
        <>
          {isMissingSome && <div className="notebook-clues"><Switch label={t('showClues')} hint={t('showCluesHint')} checked={collection.clues} onChange={showClues} /></div>}
          <section>
            <h3>
              {t('notebookSights')}
              <Count of={finds.sights} />
            </h3>
            <Sights onOpen={open} />
          </section>
          <section>
            <h3>
              {t('notebookDice')}
              <Count of={finds.dice} />
            </h3>
            <Dice onOpen={open} />
          </section>
          <section>
            <h3>
              {t('notebookSecrets')}
              <Count of={finds.secrets} />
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
