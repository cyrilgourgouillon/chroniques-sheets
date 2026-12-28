import { useSyncExternalStore } from 'react';
import {
  COATS, COLLARS, STRAY, type CatLook,
} from '@/features/appearance/pixels/cat';
import { TURN_PARTS } from '@/features/character/model';
import type { DiceSetId } from '@/features/dice/model';
import { getPreferences, usePreferences } from '@/shared/preferences';
import type { SheetHistoryEntry } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import {
  deedsOfChange, FINDS, followFight, FOUND_SETS, GIVEN_SETS, isLongFight, NIGHTS_BEFORE_CAT, RAREST_SET, SETS_BEFORE_OPAL, type Deed, type Deeds, type Fight,
} from './deeds';
import {
  COMMON_KEEPSAKES, EVENT_KEEPSAKES, KEEPSAKES, normalizeMemories, SIGHT_KEEPSAKES, WORD_KEEPSAKES, type Keepsake, type Memories, type Memory,
} from './keepsakes';

/** The dice belong to who plays, not to a character: they stay in this browser. */
const STORAGE_KEY = 'chroniques-des';

/** The same one for every character: it follows the players. */
export interface Cat extends CatLook {
  'name': string;
}

/** The longest race, and who ran it. */
export interface RaceRecord {
  metres: number;
  who: string;
}

/** The highest tower: how many dice stood, and who piled them up. */
export interface TowerRecord {
  dice: number;
  who: string;
}

/** How the rarest dice came, once: by chance, or because somebody knew what to do. */
export interface Eclipse extends Memory {
  by: 'luck' | 'ritual';
}

/** The last rest that showed something new. Looked at again, it shows the same thing, even once that is no longer new. */
export interface LastSight {
  moment: string;
  sight: Keepsake;
}

export interface Collection {
  found: readonly DiceSetId[];
  /** A cat joins the long rests. */
  hasCat: boolean;
  cat: Cat;
  /** The pages of the notebook. */
  memories: Memories;
  race: RaceRecord | null;
  tower: TowerRecord | null;
  eclipse: Eclipse | null;
  lastSight: LastSight | null;
  deeds: Readonly<Partial<Record<Deed, number>>>;
  /** The themes under which dice were thrown. */
  themes: readonly string[];
  /** The fights that go on, by character. They are kept here, not in the sheets: nothing in a file gives them away. */
  fights: Readonly<Record<string, Fight>>;
  /** Whether the notebook tells how to find the rest. Only for who asks. */
  clues: boolean;
  /** How many of its pages were there the last time that it was opened. */
  read: number;
}

const EMPTY: Collection = {
  found: [], hasCat: false, cat: { ...STRAY, name: '' }, memories: {}, race: null, tower: null, eclipse: null, lastSight: null, deeds: {}, themes: [], fights: {}, clues: false, read: 0,
};
const LONGEST_NAME = 24;

function normalizeCat(stored: unknown): Cat {
  const { name, coat, collar } = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  return {
    name: typeof name === 'string' ? name.slice(0, LONGEST_NAME) : '',
    coat: COATS.find((known) => known === coat) ?? STRAY.coat,
    collar: COLLARS.find((known) => known === collar) ?? STRAY.collar,
  };
}

/** A record of one of the small games, under the name of what is counted there. */
function normalizeRecord<Score extends string>(stored: unknown, score: Score): (Record<Score, number> & { who: string }) | null {
  if (!stored || typeof stored !== 'object') return null;
  const { [score]: best, who } = stored as Record<string, unknown>;
  return Number.isSafeInteger(best) && Number(best) > 0 ? { [score]: Number(best), who: typeof who === 'string' ? who : '' } as Record<Score, number> & { who: string } : null;
}

function normalizeEclipse(stored: unknown): Eclipse | null {
  if (!stored || typeof stored !== 'object') return null;
  const { by, on, who } = stored as Record<string, unknown>;
  if ((by !== 'luck' && by !== 'ritual') || typeof on !== 'string' || !Number.isFinite(Date.parse(on))) return null;
  return { by, on, who: typeof who === 'string' ? who : '' };
}

function normalizeLastSight(stored: unknown): LastSight | null {
  const { moment, sight } = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  const known = KEEPSAKES.find((keepsake) => keepsake === sight);
  return typeof moment === 'string' && known ? { moment, sight: known } : null;
}

function normalizeFights(stored: unknown): Collection['fights'] {
  if (!stored || typeof stored !== 'object') return {};
  return Object.fromEntries(Object.entries(stored).flatMap(([character, fight]): [string, Fight][] => {
    const { round, parts } = (fight && typeof fight === 'object' ? fight : {}) as Record<string, unknown>;
    if (!Number.isSafeInteger(round) || Number(round) < 1 || !Array.isArray(parts)) return [];
    return [[character, { round: Number(round), parts: TURN_PARTS.filter((part) => parts.includes(part)) }]];
  }));
}

/** What is counted, in the order of the finds. The commands give no dice, but the statistics tell of them. */
const COUNTED: readonly Deed[] = [...FINDS.flatMap(({ earnedBy }) => earnedBy?.deed ?? []), 'commands'];

/** All the pages that can be read. The cat has one, whether or not the day it came is known. */
const countPages = ({ found, hasCat, memories: { cat, ...others } }: Pick<Collection, 'found' | 'hasCat' | 'memories'>) => found.length + Number(hasCat) + Object.keys(others).length;

/** Something was found that nobody has read about yet. */
export const hasNews = (collection: Collection) => countPages(collection) > collection.read;

/** Whatever is stored, only known sets and whole numbers are kept. */
export function normalizeCollection(stored: unknown): Collection {
  if (!stored || typeof stored !== 'object') return EMPTY;
  const source = stored as Partial<Record<keyof Collection, unknown>>;
  const found = Array.isArray(source.found) ? source.found : [];
  const themes = Array.isArray(source.themes) ? [...new Set(source.themes.filter((theme) => typeof theme === 'string'))] : [];
  const counts: Record<string, unknown> = {
    ...(source.deeds && typeof source.deeds === 'object' ? source.deeds as Record<string, unknown> : {}), themes: themes.length,
  };
  const eclipse = normalizeEclipse(source.eclipse);
  // Whoever had called the eclipse before the ritual had its own page has it from the start.
  const called: Memories = eclipse?.by === 'ritual' ? { ritual: { on: eclipse.on, who: eclipse.who } } : {};
  const pages = { found: FOUND_SETS.filter((set) => found.includes(set)), hasCat: source.hasCat === true, memories: { ...called, ...normalizeMemories(source.memories) } };
  return {
    ...pages,
    cat: normalizeCat(source.cat),
    race: normalizeRecord(source.race, 'metres'),
    tower: normalizeRecord(source.tower, 'dice'),
    eclipse,
    lastSight: normalizeLastSight(source.lastSight),
    deeds: Object.fromEntries(COUNTED.map((deed): [Deed, unknown] => [deed, counts[deed]]).filter(([, count]) => Number.isSafeInteger(count) && Number(count) > 0)),
    themes,
    fights: normalizeFights(source.fights),
    clues: source.clues === true,
    // Before this was kept, everything had been announced: nothing is called new.
    read: Number.isSafeInteger(source.read) && Number(source.read) >= 0 ? Number(source.read) : countPages(pages),
  };
}

/** Adds what was just done, and tells which sets it has earned. */
export function withDeeds(collection: Collection, done: Deeds): { collection: Collection; earned: DiceSetId[] } {
  const deeds = { ...collection.deeds };
  COUNTED.forEach((deed) => {
    const amount = deed === 'themes' ? 0 : done[deed];
    if (amount) deeds[deed] = (deeds[deed] ?? 0) + amount;
  });
  const themes = done.theme && !collection.themes.includes(done.theme) ? [...collection.themes, done.theme] : collection.themes;
  if (themes.length) deeds.themes = themes.length;
  const found = new Set(collection.found);
  // In their order: the set that waits for the others is the last one.
  FINDS.forEach(({ set, earnedBy }) => {
    const isEarned = earnedBy ? (deeds[earnedBy.deed] ?? 0) >= earnedBy.times : found.size >= SETS_BEFORE_OPAL;
    if (isEarned) found.add(set);
  });
  return {
    collection: {
      ...collection,
      deeds,
      themes,
      found: FOUND_SETS.filter((set) => found.has(set)),
      hasCat: collection.hasCat || (deeds.nights ?? 0) >= NIGHTS_BEFORE_CAT,
    },
    earned: [...found].filter((set) => !collection.found.includes(set)),
  };
}

function readStored(): Collection {
  try {
    return normalizeCollection(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
  } catch {
    return EMPTY;
  }
}

const listeners = new Set<() => void>();
let current: Collection | undefined;
/** The sets just earned, until they are shown. */
let waiting: readonly DiceSetId[] = [];

export function getCollection(): Collection {
  current ??= readStored();
  return current;
}

function publish(next: Collection) {
  current = next;
  listeners.forEach((listener) => listener());
}

function write(next: Collection) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Found again another day, when the storage answers.
  }
  publish(next);
}

/** Nothing is found with the plain sheet, and nothing counts towards it either: the notebook stays as it was. */
const unlessPlain = <Args extends unknown[]>(record: (...args: Args) => void) => (...args: Args) => {
  if (!getPreferences().plainSheet) record(...args);
};

const now = (who: string): Memory => ({ on: new Date().toISOString(), who: who.trim() });

export const recordDeeds = unlessPlain((done: Deeds, who: string = '') => {
  if (!Object.values(done).some(Boolean)) return;
  const { collection, earned } = withDeeds(getCollection(), done);
  if (earned.length) waiting = [...waiting, ...earned];
  write(earned.includes(RAREST_SET) ? { ...collection, eclipse: { by: 'luck', ...now(who) } } : collection);
});

/** The two dice were held as they should. The dice of the eclipse only come once, and luck may have brought them first. */
export const callEclipse = unlessPlain((who: string) => {
  const collection = getCollection();
  const { found, memories } = collection;
  const memory = now(who);
  const noted = { ...collection, memories: { ritual: memory, ...memories } };
  if (found.includes(RAREST_SET)) {
    if (!memories.ritual) write(noted);
    return;
  }
  waiting = [...waiting, RAREST_SET];
  write({ ...noted, found: FOUND_SETS.filter((set) => set === RAREST_SET || found.includes(set)), eclipse: { by: 'ritual', ...memory } });
});

/** What a change of this character's sheet has earned, a fight that lasts included. */
export const recordChange = unlessPlain((change: SheetHistoryEntry<SheetData>, character: string) => {
  const collection = getCollection();
  const fight = collection.fights[character] ?? null;
  const next = followFight(fight, change);
  if (next !== fight) {
    const { [character]: over, ...others } = collection.fights;
    write({ ...collection, fights: next ? { ...others, [character]: next } : others });
  }
  recordDeeds({ ...deedsOfChange(change), longFights: !isLongFight(fight) && isLongFight(next) ? 1 : 0 });
});

/** Only the first time is written down. A rest gives its moment as well. */
export const remember = unlessPlain((keepsake: Keepsake, who: string, moment?: string) => {
  const collection = getCollection();
  if (collection.memories[keepsake]) return;
  write({
    ...collection, memories: { ...collection.memories, [keepsake]: now(who) }, lastSight: moment ? { moment, sight: keepsake } : collection.lastSight,
  });
});

/** Only the longest race is kept, whoever runs. */
export const recordRace = unlessPlain((metres: number, who: string) => {
  const collection = getCollection();
  if (metres > (collection.race?.metres ?? 0)) write({ ...collection, race: { metres, who: who.trim() } });
});

/** Nor is any tower but the highest. */
export const recordTower = unlessPlain((dice: number, who: string) => {
  const collection = getCollection();
  if (dice > (collection.tower?.dice ?? 0)) write({ ...collection, tower: { dice, who: who.trim() } });
});

export const changeCat = (changes: Partial<Cat>) => write({ ...getCollection(), cat: normalizeCat({ ...getCollection().cat, ...changes }) });

export const showClues = (clues: boolean) => write({ ...getCollection(), clues });

/** The notebook is open: what it holds is no longer news. */
export function markRead() {
  const collection = getCollection();
  const read = countPages(collection);
  if (read !== collection.read) write({ ...collection, read });
}

export function dismissEarned() {
  waiting = waiting.slice(1);
  publish(getCollection());
}

/** What is given at once, with what was found: the rarest of them has to be there already. */
const withGiven = (found: readonly DiceSetId[]) => FOUND_SETS.filter((set) => GIVEN_SETS.includes(set) || found.includes(set));

export const findEverySet = unlessPlain(() => write({ ...getCollection(), found: withGiven(getCollection().found) }));

/** What the notebook still hides: dice, sights, the cat and the secrets. The rarest dice are apart, with what they show: nobody is expected to have them. */
export const leftToFind = ({ found, hasCat, memories }: Collection) => (
  GIVEN_SETS.filter((set) => !found.includes(set)).length + COMMON_KEEPSAKES.filter((keepsake) => !memories[keepsake] && !(keepsake === 'cat' && hasCat)).length
);

/** All of it at once. What was already found keeps its date and its witness, and nothing is counted as earned. */
export const withEverything = (collection: Collection, memory: Memory): Collection => ({
  ...collection,
  found: withGiven(collection.found),
  hasCat: true,
  memories: { ...Object.fromEntries(COMMON_KEEPSAKES.map((keepsake) => [keepsake, memory])), ...collection.memories },
});

export const findEverything = unlessPlain((who: string) => {
  // Nothing is left to unwrap one by one.
  waiting = [];
  write(withEverything(getCollection(), now(who)));
});

/** How much of each kind was found, out of all there is, as the notebook tells it. */
export function countFinds({ found, hasCat, memories }: Pick<Collection, 'found' | 'hasCat' | 'memories'>) {
  const seen = (keepsakes: readonly Keepsake[]) => keepsakes.filter((keepsake) => memories[keepsake]).length;
  return {
    sights: { found: seen(SIGHT_KEEPSAKES) + Number(hasCat), total: SIGHT_KEEPSAKES.length + 1 },
    // The first ones belong to everybody.
    dice: { found: found.length + 1, total: FOUND_SETS.length + 1 },
    secrets: { found: seen(WORD_KEEPSAKES) + seen(EVENT_KEEPSAKES), total: WORD_KEEPSAKES.length + EVENT_KEEPSAKES.length },
  };
}

/** Everything was found, one thing after the other. The old code is not one of them: it is only for who does not look. */
export const hasFoundAll = (collection: Collection) => leftToFind(collection) - Number(!collection.memories.code) === 0;

/** Whether the old code opened pages: all those that it opened bear its own time. */
export const usedCode = ({ memories: { code, ...others } }: Collection) => code !== undefined && Object.values(others).some(({ on }) => on === code.on);

/** Everything is to be found again, and every count starts over. */
export function forgetCollection() {
  waiting = [];
  write(EMPTY);
}

function subscribe(listener: () => void) {
  const onStorage = ({ key }: StorageEvent) => {
    if (key === STORAGE_KEY || key === null) publish(readStored());
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export const useCollection = (): Collection => useSyncExternalStore(subscribe, getCollection);

/** Null as long as it only watches from the woods. It goes back there with the plain sheet. */
export function useCat(): Cat | null {
  const { hasCat, cat } = useCollection();
  const { plainSheet } = usePreferences();
  return hasCat && !plainSheet ? cat : null;
}

/** The notebook only exists once there is something to write in it. */
export const hasNotebook = ({ found, hasCat, memories }: Collection) => found.length > 0 || hasCat || Object.keys(memories).length > 0;

/** Whether it shows: the plain sheet puts it away. */
export function useHasNotebook() {
  const collection = useCollection();
  const { plainSheet } = usePreferences();
  return hasNotebook(collection) && !plainSheet;
}

/** The sets that wait to be shown, the oldest first. */
export const useEarnedSets = () => useSyncExternalStore(subscribe, () => waiting);
