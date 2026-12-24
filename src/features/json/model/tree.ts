import { normalized } from '@/shared/utils/normalized';

export type JsonValue = string | number | boolean | null | JsonBranch;
export type JsonBranch = JsonValue[] | { [key: string]: JsonValue };
export type JsonPath = readonly string[];

export const pathKey = (path: JsonPath) => JSON.stringify(path);

export const isBranch = (value: JsonValue): value is JsonBranch => typeof value === 'object' && value !== null;

export const childrenOf = (branch: JsonBranch): [string, JsonValue][] => Object.entries(branch);

/** The same document with another value at this place. The rest is shared, not copied. */
export function withValue(root: JsonValue, [key, ...rest]: JsonPath, value: JsonValue): JsonValue {
  if (key === undefined || !isBranch(root)) return value;
  if (Array.isArray(root)) return root.map((child, index) => (String(index) === key ? withValue(child, rest, value) : child));
  return { ...root, [key]: withValue(root[key], rest, value) };
}

/** What was typed, as the kind of value that it replaces. Undefined when it cannot be one. */
export function readAs(previous: JsonValue, text: string): JsonValue | undefined {
  if (typeof previous === 'number') return text.trim() && Number.isFinite(Number(text)) ? Number(text) : undefined;
  return previous === null && !text ? null : text;
}

/** The fields that name a thing, in the format of the sheet. */
const NAMES = ['name', 'title', 'label', 'nom', 'titre', 'characterName'];

export function nameOf(branch: JsonBranch): string {
  if (Array.isArray(branch)) return '';
  return String(NAMES.map((name) => branch[name]).find((value) => typeof value === 'string' && value) ?? '');
}

/** The sheet writes most of its boxes as text. */
export const isBox = (value: JsonValue) => typeof value === 'boolean' || value === 'true' || value === 'false';

/** The box once ticked, or emptied, written the same way. */
export const flipped = (value: JsonValue): JsonValue => (typeof value === 'boolean' ? !value : String(value !== 'true'));

/** What a closed branch holds, in a few words: its name, its values when they are simple, or its fields. */
export function summaryOf(branch: JsonBranch): string {
  const children = childrenOf(branch);
  if (Array.isArray(branch)) {
    return children.map(([, child]) => (isBranch(child) ? summaryOf(child) : String(child))).join(', ');
  }
  return nameOf(branch) || children.map(([key]) => key).join(', ');
}

/** Every branch of the document, to open them all at once. */
export function branchesOf(root: JsonValue, path: JsonPath = []): string[] {
  if (!isBranch(root)) return [];
  return [pathKey(path), ...childrenOf(root).flatMap(([key, child]) => branchesOf(child, [...path, key]))];
}

export interface JsonMatches {
  /** What answers, with the way that leads to it and what it holds. */
  shown: ReadonlySet<string>;
  /** The branches to open for the answers to be in sight. */
  opened: ReadonlySet<string>;
  count: number;
}

/** Looks for a text among the keys and the values. */
export function matchesIn(root: JsonValue, query: string): JsonMatches {
  const needle = normalized(query).trim();
  const shown = new Set<string>();
  const opened = new Set<string>();
  let count = 0;
  const visit = (value: JsonValue, path: JsonPath, isInMatch: boolean): boolean => {
    const key = path.at(-1);
    const isMatch = (key !== undefined && normalized(key).includes(needle)) || (!isBranch(value) && normalized(value).includes(needle));
    if (isMatch) count += 1;
    const inside = isBranch(value) ? childrenOf(value).map(([name, child]) => visit(child, [...path, name], isInMatch || isMatch)) : [];
    const leads = inside.some(Boolean);
    if (leads) opened.add(pathKey(path));
    if (leads || isMatch || isInMatch) shown.add(pathKey(path));
    return leads || isMatch;
  };
  if (needle) visit(root, [], false);
  return { shown, opened, count };
}
