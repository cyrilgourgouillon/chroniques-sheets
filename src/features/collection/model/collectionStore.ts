import { useSyncExternalStore } from 'react';
import {
  COATS, COLLARS, STRAY, type CatLook,
} from '@/features/appearance/pixels/cat';
import type { DiceSetId } from '@/features/dice/model';
import {
  FINDS, FOUND_SETS, NIGHTS_BEFORE_CAT, SETS_BEFORE_OPAL, type Deed, type Deeds,
} from './deeds';
import { normalizeMemories, type Keepsake, type Memories } from './keepsakes';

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

export interface Collection {
  found: readonly DiceSetId[];
  /** A cat joins the long rests. */
  hasCat: boolean;
  cat: Cat;
  /** The pages of the notebook. */
  memories: Memories;
  race: RaceRecord | null;
  deeds: Readonly<Partial<Record<Deed, number>>>;
  /** The themes under which dice were thrown. */
  themes: readonly string[];
}

const EMPTY: Collection = {
  found: [], hasCat: false, cat: { ...STRAY, name: '' }, memories: {}, race: null, deeds: {}, themes: [],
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

function normalizeRace(stored: unknown): RaceRecord | null {
  if (!stored || typeof stored !== 'object') return null;
  const { metres, who } = stored as Record<string, unknown>;
  return Number.isSafeInteger(metres) && Number(metres) > 0 ? { metres: Number(metres), who: typeof who === 'string' ? who : '' } : null;
}

/** What is counted, in the order of the finds. */
const COUNTED: readonly Deed[] = FINDS.flatMap(({ earnedBy }) => earnedBy?.deed ?? []);

/** Whatever is stored, only known sets and whole numbers are kept. */
export function normalizeCollection(stored: unknown): Collection {
  if (!stored || typeof stored !== 'object') return EMPTY;
  const source = stored as Partial<Record<keyof Collection, unknown>>;
  const found = Array.isArray(source.found) ? source.found : [];
  const themes = Array.isArray(source.themes) ? [...new Set(source.themes.filter((theme) => typeof theme === 'string'))] : [];
  const counts: Record<string, unknown> = {
    ...(source.deeds && typeof source.deeds === 'object' ? source.deeds as Record<string, unknown> : {}), themes: themes.length,
  };
  return {
    found: FOUND_SETS.filter((set) => found.includes(set)),
    hasCat: source.hasCat === true,
    cat: normalizeCat(source.cat),
    memories: normalizeMemories(source.memories),
    race: normalizeRace(source.race),
    deeds: Object.fromEntries(COUNTED.map((deed): [Deed, unknown] => [deed, counts[deed]]).filter(([, count]) => Number.isSafeInteger(count) && Number(count) > 0)),
    themes,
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

function getCollection(): Collection {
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

export function recordDeeds(done: Deeds) {
  if (!Object.values(done).some(Boolean)) return;
  const { collection, earned } = withDeeds(getCollection(), done);
  if (earned.length) waiting = [...waiting, ...earned];
  write(collection);
}

/** Only the first time is written down. */
export function remember(keepsake: Keepsake, who: string) {
  const collection = getCollection();
  if (collection.memories[keepsake]) return;
  write({ ...collection, memories: { ...collection.memories, [keepsake]: { on: new Date().toISOString(), who: who.trim() } } });
}

/** Only the longest race is kept, whoever runs. */
export function recordRace(metres: number, who: string) {
  const collection = getCollection();
  if (metres > (collection.race?.metres ?? 0)) write({ ...collection, race: { metres, who: who.trim() } });
}

export const changeCat = (changes: Partial<Cat>) => write({ ...getCollection(), cat: normalizeCat({ ...getCollection().cat, ...changes }) });

export function dismissEarned() {
  waiting = waiting.slice(1);
  publish(getCollection());
}

/** Reveals just the named set, without changing the earned counters. */
export function findSet(value: string): boolean {
  const collection = getCollection();
  const set = FOUND_SETS.find((id) => id === value);
  if (!set || collection.found.includes(set)) return false;
  const found = [...collection.found, set];
  const { collection: next, earned } = withDeeds({ ...collection, found }, {});
  waiting = [...waiting, ...earned];
  write(next);
  return true;
}

/** Reveals all dice sets in the collection. */
export const findEverySet = () => write({ ...getCollection(), found: FOUND_SETS });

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

/** Null as long as it only watches from the woods. */
export function useCat(): Cat | null {
  const { hasCat, cat } = useCollection();
  return hasCat ? cat : null;
}

/** The notebook only exists once there is something to write in it. */
export const hasNotebook = ({ found, hasCat, memories }: Collection) => found.length > 0 || hasCat || Object.keys(memories).length > 0;

/** The sets that wait to be shown, the oldest first. */
export const useEarnedSets = () => useSyncExternalStore(subscribe, () => waiting);
