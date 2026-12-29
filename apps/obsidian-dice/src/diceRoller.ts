/** One kind of dice of a formula, as the plugin Dice Roller sees it. */
export interface DiceOfRoller {
  /** Dice Roller wants to show them on the screen. */
  shouldRender: boolean;
  faces: { min: number; max: number };
  /** `kh`, `kl`, `r`, `!`… by their name in the formula. */
  modifiers?: ReadonlyMap<string, { data: number }>;
  canRender: () => boolean;
  getValueSync: () => number;
  /** Throws one die, and says what it shows. */
  getValue: (shapes?: unknown) => Promise<number>;
}

/** What Dice Roller offers to the other plugins. */
export interface DiceRoller {
  data?: { renderTime?: number | string; scaler?: number };
  getRoller: (formula: string) => { buildDiceTree?: () => void; children?: DiceOfRoller[] } | null;
}

declare global {
  interface Window {
    DiceRoller?: DiceRoller;
  }
}

export interface AskedDie {
  sides: number;
  value: number;
  /** The dice of the same `NdX` are kept or left out together. */
  group?: object;
  keep?: { rank: 'highest' | 'lowest'; count: number };
  /** It may be thrown again, or bring others: this is not its last word. */
  mayChange?: boolean;
}

const SOLIDS: readonly number[] = [4, 6, 8, 10, 12, 20, 100];
const NEEDED = ['canRender', 'getValueSync', 'getValue'] as const;
const THROWS_AGAIN = ['r', '!', '!!', 'u'];

/** What the formula says of the dice of a group, once they have stopped. */
function fateOf(group: DiceOfRoller): Pick<AskedDie, 'group' | 'keep' | 'mayChange'> {
  const { modifiers } = group;
  if (THROWS_AGAIN.some((name) => modifiers?.has(name))) return { group, mayChange: true };
  const [highest, lowest] = ['kh', 'kl'].map((name) => modifiers?.get(name)?.data);
  if (highest) return { group, keep: { rank: 'highest', count: highest } };
  return lowest ? { group, keep: { rank: 'lowest', count: lowest } } : { group };
}

/**
 * Dice Roller keeps reading the formulas and drawing the numbers. Only when it is about to show a die,
 * `throwDie` shows it instead, and answers whether it could. Dice of other games stay as they were.
 * Gives back a way to undo all that, or null when Dice Roller no longer works as expected.
 */
export function lendDice(diceRoller: DiceRoller, throwDie: (die: AskedDie) => Promise<boolean>): (() => void) | null {
  const roller = diceRoller.getRoller('1d20');
  roller?.buildDiceTree?.();
  const [d20] = roller?.children ?? [];
  const kind = d20 && Object.getPrototypeOf(d20) as DiceOfRoller;
  if (!kind || !NEEDED.every((name) => typeof kind[name] === 'function')) return null;

  const { getValue: ownThrow } = kind;
  async function getValue(this: DiceOfRoller, shapes?: unknown) {
    const { min, max } = this.faces;
    // Fudge and stunt dice are built upon this kind: they have their own faces.
    const isKnown = Object.getPrototypeOf(this) === kind && min === 1 && SOLIDS.includes(max);
    if (!this.shouldRender || !isKnown || !this.canRender()) return ownThrow.call(this, shapes);
    // The table can decline a large group before reading any face. Once a face
    // has been requested, even a rendering failure must keep the same number.
    let rolled: number | undefined;
    const die = this;
    const request = {
      sides: max,
      get value() {
        rolled ??= die.getValueSync();
        return rolled;
      },
      ...fateOf(this),
    };
    const shown = await throwDie(request);
    return shown ? request.value : rolled ?? ownThrow.call(this, shapes);
  }
  kind.getValue = getValue;
  return () => { if (kind.getValue === getValue) kind.getValue = ownThrow; };
}
