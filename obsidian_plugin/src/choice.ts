import { diceSetNamed, type DiceSetId } from '@/features/dice/model/diceSets';
import { GEMS, type GemName } from '@/features/dice/model/gems';
import { pickGem } from '@/features/dice/scene/gems';

/** The accent of the vault, or one of the six gems. */
export type DieColor = 'accent' | GemName;

/** What the player has chosen. */
export interface Choice {
  set: DiceSetId;
  color: DieColor;
  /** What a natural 20 or a natural 1 sets off. */
  effects: boolean;
}

/**
 * The accents of the themes of the sheet, from `themes.css`: each of them gives its gem to the dice.
 * The colours of the gems themselves would not all do, as their hue is compared in linear light.
 */
const ACCENTS: Record<GemName, string> = {
  ruby: '#a0472f', amber: '#7c5e1c', emerald: '#446a3c', lagoon: '#34666a', sapphire: '#386492', amethyst: '#6953a0',
};
export const GEM_NAMES = Object.keys(ACCENTS) as GemName[];
export const COLORS: readonly DieColor[] = ['accent', ...GEM_NAMES];

export const readColor = (stored: unknown): DieColor => COLORS.find((color) => color === stored) ?? 'accent';

/** Whatever was stored, by this version or by an earlier one. */
export function readChoice(stored: unknown): Choice {
  const source = (stored && typeof stored === 'object' ? stored : {}) as Record<string, unknown>;
  return { set: diceSetNamed(source.set).id as DiceSetId, color: readColor(source.color), effects: source.effects !== false };
}

/** The accent of the vault, whatever the way its theme writes it. */
function accentOf(page: Document) {
  const probe = page.createElement('i');
  probe.style.color = 'var(--interactive-accent)';
  page.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  const context = page.createElement('canvas').getContext('2d');
  if (!context) return ACCENTS.amethyst;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  return `#${[...context.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

/** The colour that the dice are asked to take. */
export const accentFor = (color: DieColor, page: Document) => (color === 'accent' ? accentOf(page) : ACCENTS[color]);

/** The gem that they really take. */
export function gemFor(color: DieColor, page: Document): GemName {
  if (color !== 'accent') return color;
  const gem = pickGem('gems', 20, accentOf(page));
  return GEM_NAMES.find((name) => GEMS[name] === gem) ?? 'amethyst';
}
