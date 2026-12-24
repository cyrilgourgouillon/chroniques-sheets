import type { App } from 'obsidian';
import { DICE_SETS } from '@/features/dice/model/diceSets';
import { RANDOM_DICE } from '@/features/dice/model/randomDice';
import {
  COLORS, readColor, readSet, type Choice,
} from './choice';
import { nameOfColor, nameOfSet, say } from './words';

/** The panel where Dice Roller keeps its buttons and its latest results. */
const PANEL = 'DICE_ROLLER_VIEW';
const CHOICE = 'chroniques-des-choice';
/** The panel fills itself a moment after it has opened. */
const FILLS_IN_MS = 300;

const panelsOf = ({ workspace }: App) => workspace.getLeavesOfType(PANEL)
  .flatMap(({ view: { contentEl } }) => (contentEl?.classList.contains('dice-roller-view') ? [contentEl] : []));

/** One list, that knows which part of the choice it stands for. */
function createList(page: Document, part: 'set' | 'color', options: readonly [value: string, name: string][], onChange: (value: string) => void) {
  const label = page.createElement('label');
  const select = page.createElement('select');
  select.className = 'dropdown';
  select.dataset.part = part;
  options.forEach(([value, name]) => select.add(new Option(name, value)));
  select.addEventListener('change', () => onChange(select.value));
  label.append(say(part), select);
  return label;
}

/** Shows in the panels what was chosen, there or in the settings. */
export function showInPanel(app: App, choice: Choice) {
  panelsOf(app).forEach((panel) => panel.querySelectorAll<HTMLSelectElement>(`.${CHOICE} select`).forEach((select) => {
    Object.assign(select, { value: select.dataset.part === 'color' ? choice.color : choice.set });
  }));
}

/** Adds the choice of the dice to the panel of Dice Roller. Done once for each panel. */
export function offerInPanel(app: App, readChosen: () => Choice, choose: (changes: Partial<Choice>) => void) {
  panelsOf(app).forEach((panel) => {
    if (panel.querySelector(`.${CHOICE}`)) return;
    if (!panel.childElementCount) {
      window.setTimeout(() => { if (panel.isConnected && panel.childElementCount) offerInPanel(app, readChosen, choose); }, FILLS_IN_MS);
      return;
    }
    const page = panel.ownerDocument;
    const lists = page.createElement('div');
    lists.className = CHOICE;
    lists.append(
      createList(page, 'set', [[RANDOM_DICE, say('random')], ...DICE_SETS.map(({ id }, index) => [id, nameOfSet(index)] satisfies [string, string])], (value) => choose({ set: readSet(value) })),
      createList(page, 'color', COLORS.map((color) => [color, nameOfColor(color)]), (value) => choose({ color: readColor(value) })),
    );
    const formula = panel.querySelector('.dice-roller-formula');
    if (formula) formula.after(lists);
    else panel.append(lists);
    showInPanel(app, readChosen());
  });
}

export function leavePanel(app: App) {
  panelsOf(app).forEach((panel) => panel.querySelector(`.${CHOICE}`)?.remove());
}
