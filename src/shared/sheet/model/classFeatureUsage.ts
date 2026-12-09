import { CLASS_FEATURES, CLASS_FEATURES_USED } from '../sheetLists';
import type { SheetData } from '../types';

export const CLASS_FEATURE_RESTS = [
  { rest: 'court', labelKey: 'shortRest' },
  { rest: 'long', labelKey: 'longRest' },
] as const;

type Rest = typeof CLASS_FEATURE_RESTS[number]['rest'];

function wholeNumber(value: unknown) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+$/u.test(value))) return undefined;
  const count = Number(value);
  return Number.isSafeInteger(count) && count >= 0 ? count : undefined;
}

export function classFeatureUsage(data: SheetData, row: number) {
  if (data[CLASS_FEATURES.field(row, 'innee')] === 'true') return null;

  const maximum = wholeNumber(data[CLASS_FEATURES.field(row, 'usages_max')]) || 1;
  const legacySpent = data[CLASS_FEATURES_USED.field(row)] === 'true' ? 1 : 0;
  const spent = Math.min(maximum, wholeNumber(data[CLASS_FEATURES.field(row, 'usages_depenses')]) ?? legacySpent);
  return { maximum, spent, remaining: maximum - spent };
}

export function classFeatureRecovery(data: SheetData, row: number, rest: Rest) {
  const mode = data[CLASS_FEATURES.field(row, `recup_${rest}`)];
  if (mode === 'partial') {
    const amount = wholeNumber(data[CLASS_FEATURES.field(row, `recup_${rest}_quantite`)]) || 1;
    return { mode: 'partial', amount } as const;
  }
  if (mode === 'all' || mode === 'none') return { mode } as const;

  // Older sheets recovered all uses on a long rest if either flag was set.
  const legacyRecovery = data[CLASS_FEATURES.field(row, `repos_${rest}`)] === 'true'
    || (rest === 'long' && data[CLASS_FEATURES.field(row, 'repos_court')] === 'true');
  return { mode: legacyRecovery ? 'all' : 'none' } as const;
}

function withSpentUses(data: SheetData, changes: [row: number, spent: number][]) {
  if (!changes.length) return data;
  const next = { ...data };
  changes.forEach(([row, spent]) => {
    delete next[CLASS_FEATURES_USED.field(row)];
    const field = CLASS_FEATURES.field(row, 'usages_depenses');
    if (spent) next[field] = String(spent);
    else delete next[field];
  });
  return next;
}

export function adjustClassFeatureUses(data: SheetData, row: number, change: -1 | 1) {
  const usage = classFeatureUsage(data, row);
  if (!usage) return data;
  const spent = usage.spent + change;
  if (spent < 0 || spent > usage.maximum) return data;
  return withSpentUses(data, [[row, spent]]);
}

export function recoverClassFeatureUses(data: SheetData, rest: Rest) {
  const rows = new Set<number>();
  Object.keys(data).forEach((field) => {
    const match = field.match(/^(?:capacite_utilisee(\d+)|capacite(\d+)_usages_depenses)$/u);
    if (match) rows.add(Number(match[1] || match[2]) - 1);
  });

  const changes: [number, number][] = [];
  rows.forEach((row) => {
    const usage = classFeatureUsage(data, row);
    if (!usage?.spent) return;
    const recovery = classFeatureRecovery(data, row, rest);
    if (recovery.mode === 'all') changes.push([row, 0]);
    if (recovery.mode === 'partial') changes.push([row, Math.max(0, usage.spent - recovery.amount)]);
  });
  return withSpentUses(data, changes);
}
