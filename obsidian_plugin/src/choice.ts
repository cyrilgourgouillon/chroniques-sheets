import { diceSetNamed, type DiceSetId } from '@/features/dice/model/diceSets';
import { GEM_NAMES, GEMS, type GemName } from '@/features/dice/model/gems';
import { RANDOM_DICE } from '@/features/dice/model/randomDice';
import { NO_DYE, pickGem } from '@/features/dice/scene/gems';

/** The accent of the vault, that of the dice set, or one of the six gems. */
export type DieColor = 'accent' | 'own' | GemName;

/** One of the sets, or others for each throw. */
export type ChosenSet = DiceSetId | typeof RANDOM_DICE;

/** What the player has chosen. */
export interface Choice {
  set: ChosenSet;
  color: DieColor;
  /** What a natural 20 or a natural 1 sets off. */
  effects: boolean;
}

export const COLORS: readonly DieColor[] = ['accent', 'own', ...GEM_NAMES];

export const readColor = (stored: unknown): DieColor => COLORS.find((color) => color === stored) ?? 'accent';

export const readSet = (stored: unknown) => (stored === RANDOM_DICE ? RANDOM_DICE : diceSetNamed(stored).id as DiceSetId);

/** Whatever was stored, by this version or by an earlier one. */
export function readChoice(stored: unknown): Choice {
  const source = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  return { set: readSet(source.set), color: readColor(source.color), effects: source.effects !== false };
}

/** The accent of the vault, whatever the way its theme writes it. */
function accentOf(page: Document) {
  const probe = page.createElement('i');
  probe.style.color = 'var(--interactive-accent)';
  page.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  const context = page.createElement('canvas').getContext('2d');
  if (!context) return 'amethyst';
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  return `#${[...context.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

/** What the d20 is asked to be dyed with. */
export function dyeFor(color: DieColor, page: Document) {
  if (color === 'own') return NO_DYE;
  return color === 'accent' ? accentOf(page) : color;
}

/** The gem that it really takes, unless it is that of its set. */
export function gemFor(color: DieColor, page: Document): GemName | 'own' {
  if (color !== 'accent') return color;
  const gem = pickGem('gems', 20, accentOf(page));
  return GEM_NAMES.find((name) => GEMS[name] === gem) ?? 'amethyst';
}
