import {
  HIGHEST_NUMBER, PORTRAIT_FIELDS, RINGS, STATES, type Ring, type State,
} from '@chroniques/portrait';
import { tradeOf, type Guest, type Person } from '@chroniques/portrait/crowd';

export type Id = string;

/** What their token shows, besides their face. */
export interface TokenChoice {
  ring: Ring;
  number: number;
  state: State;
}
export const PLAIN_TOKEN: TokenChoice = { ring: 'metal', number: 0, state: 'well' };

/** Why a poster of them hangs on every door. */
export const CAUSES = ['any', 'alive', 'missing'] as const;
export interface PosterChoice {
  cause: (typeof CAUSES)[number];
  reason: string;
  reward: string;
}
export const BLANK_POSTER: PosterChoice = { cause: 'any', reason: '', reward: '' };

export interface Somebody extends Guest {
  id: Id;
  /** Where they are kept. Empty when they are in none. */
  folder: string;
  token: TokenChoice;
  /** Once somebody has written on it. */
  poster?: PosterChoice;
}

const LONGEST = 60;
export const LONGEST_FOLDER = 40;
export const LONGEST_REASON = 110;
export const LONGEST_REWARD = 40;

/** No two people of a browser have the same one, nor two people of two browsers. */
export const newId = (): Id => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export const settle = (guest: Guest): Somebody => ({
  ...guest, id: newId(), folder: '', token: PLAIN_TOKEN,
});

const recordOf = (value: unknown) => (value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, unknown>;

function readToken(stored: unknown): TokenChoice {
  const { ring, number, state } = recordOf(stored);
  return {
    ring: RINGS.find((known) => known === ring) ?? PLAIN_TOKEN.ring,
    number: Number.isInteger(number) ? Math.min(HIGHEST_NUMBER, Math.max(0, number as number)) : 0,
    state: STATES.find(({ value }) => value === state)?.value ?? PLAIN_TOKEN.state,
  };
}

const textIn = (value: unknown, longest: number) => (typeof value === 'string' ? value.slice(0, longest) : '');

function readPoster(stored: unknown): Pick<Somebody, 'poster'> {
  const { cause, reason, reward } = recordOf(stored);
  const poster: PosterChoice = { cause: CAUSES.find((known) => known === cause) ?? BLANK_POSTER.cause, reason: textIn(reason, LONGEST_REASON), reward: textIn(reward, LONGEST_REWARD) };
  return poster.cause !== BLANK_POSTER.cause || poster.reason || poster.reward ? { poster } : {};
}

/** Whatever was stored, or comes from a file that anyone can edit. Null when nobody is there. */
export function readSomebody(stored: unknown): Somebody | null {
  const {
    id, trade, folder, token, fields, poster,
  } = recordOf(stored);
  const known: Person = Object.fromEntries(Object.entries(recordOf(fields)).flatMap(([field, value]) => (PORTRAIT_FIELDS.includes(field) && typeof value === 'string' && value ? [[field, value.slice(0, LONGEST)]] : [])));
  if (typeof id !== 'string' || !id || !known.avatar_race) return null;
  return {
    id: id.slice(0, LONGEST), trade: tradeOf(trade)?.value ?? null, folder: textIn(folder, LONGEST_FOLDER).trim(), token: readToken(token), fields: known, ...readPoster(poster),
  };
}

/** Each of them once. */
export function readPeople(stored: unknown): Somebody[] {
  const people = (Array.isArray(stored) ? stored : []).flatMap((one: unknown) => readSomebody(one) ?? []);
  return people.filter(({ id }, index) => people.findIndex((other) => other.id === id) === index);
}

/** Their name, or else what they live from. */
export const calledBy = ({ fields }: Guest) => fields.nom_personnage?.trim() || fields.classe || fields.espece || '';
export const describe = (one: Guest) => [...new Set([calledBy(one), one.fields.classe, one.fields.espece])].filter(Boolean).join(', ');

/** In the order of the alphabet, and first those who are in none. */
export function foldersOf(people: readonly Somebody[], language: string) {
  const names = [...new Set(people.map(({ folder }) => folder))].sort((one, other) => one.localeCompare(other, language, { numeric: true, sensitivity: 'base' }));
  return names.map((name) => ({ name, people: people.filter(({ folder }) => folder === name) }));
}

/** What people call them at the table. Without a name, a trade is the same for all: a bandit is a bandit. */
const kindOf = (one: Somebody) => one.fields.nom_personnage?.trim() || one.trade || calledBy(one);
export const hasNamesakes = (people: readonly Somebody[]) => new Set(people.map(kindOf)).size < people.length;

/** Those who go by the same name get a number each, unless they have one: Guard 1, Guard 2. */
export function numbered(people: readonly Somebody[]): Somebody[] {
  const next = new Map<string, number>();
  return people.map((one) => {
    const name = kindOf(one);
    const namesakes = people.filter((other) => kindOf(other) === name);
    if (one.token.number || namesakes.length < 2) return one;
    const taken = namesakes.map(({ token }) => token.number);
    let number = (next.get(name) ?? 0) + 1;
    while (taken.includes(number)) number += 1;
    next.set(name, number);
    return { ...one, token: { ...one.token, number: Math.min(HIGHEST_NUMBER, number) } };
  });
}
