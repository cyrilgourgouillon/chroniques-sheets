import { fieldText } from '@/shared/sheet/fieldText';
import { roundsLeft, withRounds } from '@/shared/sheet/model/durations';
import type { SheetData } from '@/shared/sheet/types';

const EFFECTS = 'effets';

/** The state an effect stands for, apart from the conditions of the rules. */
export const effectState = (name: string) => `effect:${name}`;

/** What acts on the character without being a condition: a blessing, a rage. The player names them. */
export function activeEffects(data: SheetData): string[] {
  const names: unknown = data[EFFECTS];
  return Array.isArray(names) ? [...new Set(names.map((name) => fieldText(name).trim()).filter(Boolean))] : [];
}

function writeEffects(data: SheetData, names: string[]): SheetData {
  const { [EFFECTS]: old, ...others } = data;
  return names.length ? { ...data, [EFFECTS]: names } : others;
}

/** Taken again, an effect starts over with its new duration. */
export function withEffect(data: SheetData, name: string, rounds: number | null = null): SheetData {
  const wanted = name.trim();
  if (!wanted) return data;
  const names = activeEffects(data);
  const next = names.includes(wanted) ? data : writeEffects(data, [...names, wanted]);
  return withRounds(next, effectState(wanted), rounds ?? roundsLeft(data, effectState(wanted)));
}

export function withoutEffect(data: SheetData, name: string): SheetData {
  const names = activeEffects(data);
  return names.includes(name) ? writeEffects(withRounds(data, effectState(name), null), names.filter((other) => other !== name)) : data;
}
