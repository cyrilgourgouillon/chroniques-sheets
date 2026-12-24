import {
  PluginSettingTab, Setting, type App, type Plugin,
} from 'obsidian';
import { DICE_SETS } from '@/features/dice/model/diceSets';
import { GEMS } from '@/features/dice/model/gems';
import { RANDOM_DICE } from '@/features/dice/model/randomDice';
import { COLORS, gemFor, type Choice } from './choice';
import { PHOTOS } from './photos';
import type { Table } from './table';
import { nameOfColor, nameOfSet, say } from './words';

/** One die of each kind. */
const HANDFUL = [4, 6, 8, 10, 12, 20];
/** The dice whose 1 and 20 have something to do together. */
const MEETING_SET = 'eclipse';

interface Source {
  readChosen: () => Choice;
  choose: (changes: Partial<Choice>) => void;
  table: Table;
}

/** The dice on photographs, their colour, their effects, and buttons to see them roll. */
export class DiceSettings extends PluginSettingTab {
  constructor(app: App, plugin: Plugin, private readonly source: Source) {
    super(app, plugin);
  }

  display() {
    const { containerEl, source: { readChosen, choose, table } } = this;
    const page = containerEl.ownerDocument;
    const chosen = readChosen();
    const add = <Tag extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: Tag, className = '', text = '') => {
      const element = page.createElement(tag);
      element.className = className;
      element.textContent = text;
      parent.append(element);
      return element;
    };
    /** One choice among several: its picture, then its name. */
    const addTile = (parent: HTMLElement, group: string, isChecked: boolean, picture: string, name: string, onChoose: () => void) => {
      const tile = add(parent, 'label');
      const radio = add(tile, 'input');
      Object.assign(radio, { type: 'radio', name: `chroniques-des-${group}`, checked: isChecked });
      radio.addEventListener('change', onChoose);
      const shown = add(tile, 'span', picture);
      tile.append(name);
      return shown;
    };

    containerEl.replaceChildren();
    add(containerEl, 'p', 'setting-item-description', say('intro'));
    if (!window.DiceRoller) add(containerEl, 'p', 'chroniques-des-warning', say('missing'));

    let showMeeting = () => {};
    const chooseSet = (set: Choice['set']) => {
      choose({ set });
      showMeeting();
    };
    const sets = add(containerEl, 'fieldset', 'chroniques-des-sets');
    add(sets, 'legend', '', say('sets'));
    /** The photographs of the colour that the d20 takes. */
    const showPhotos = () => sets.style.setProperty('--chroniques-des-photos', `url("${PHOTOS[gemFor(readChosen().color, page)]}")`);
    DICE_SETS.forEach(({ id }, index) => {
      const photo = addTile(sets, 'set', id === chosen.set, 'chroniques-des-photo', nameOfSet(index), () => chooseSet(id));
      photo.dataset.set = id;
      add(photo, 'i').style.setProperty('--row', String(index / (DICE_SETS.length - 1)));
    });
    showPhotos();
    const chance = addTile(sets, 'set', chosen.set === RANDOM_DICE, 'chroniques-des-random', '', () => chooseSet(RANDOM_DICE));
    add(chance, 'b', '', say('random'));
    chance.append(say('randomHint'));

    const colors = add(containerEl, 'fieldset', 'chroniques-des-colors');
    add(colors, 'legend', '', say('colors'));
    COLORS.forEach((color) => {
      const swatch = addTile(colors, 'color', color === chosen.color, 'chroniques-des-swatch', nameOfColor(color), () => {
        choose({ color });
        showPhotos();
      });
      const gem = gemFor(color, page);
      if (gem === 'own') {
        // All of them: it depends on the dice.
        swatch.style.background = `conic-gradient(${[...Object.values(GEMS), GEMS.ruby].map(({ ramp }) => ramp[2]).join(', ')})`;
        return;
      }
      const [, dark, plain, light] = GEMS[gem].ramp;
      swatch.style.background = `linear-gradient(135deg, ${light}, ${plain} 45%, ${dark})`;
    });
    add(containerEl, 'p', 'setting-item-description', say('colorsHint'));

    const tries = page.createElement('div');
    tries.className = 'chroniques-des-tries';
    const addTry = (name: string, className: string, throwDice: () => void) => {
      const button = add(tries, 'button', className, name);
      button.addEventListener('click', throwDice);
      return button;
    };
    addTry(say('throwAll'), 'mod-cta', () => HANDFUL.forEach((sides) => table.throwDie({ sides, value: 1 + Math.floor(Math.random() * sides) })));
    const effects = [
      addTry(say('throwTwenty'), '', () => table.throwDie({ sides: 20, value: 20 })),
      addTry(say('throwOne'), '', () => table.throwDie({ sides: 20, value: 1 })),
      addTry(say('throwBoth'), '', () => {
        // The two dice of an advantage.
        const group = {};
        [1, 20].forEach((value) => table.throwDie({
          sides: 20, value, group, keep: { rank: 'highest', count: 1 },
        }));
      }),
    ];
    const [, , meeting] = effects;
    showMeeting = () => { meeting.hidden = readChosen().set !== MEETING_SET; };
    showMeeting();
    const allowEffects = (isOn: boolean) => effects.forEach((button) => { button.disabled = !isOn; });
    allowEffects(chosen.effects);

    new Setting(containerEl).setName(say('effects')).setDesc(say('effectsHint')).addToggle((toggle) => {
      toggle.setValue(chosen.effects).onChange((isOn) => {
        choose({ effects: isOn });
        allowEffects(isOn);
      });
    });
    containerEl.append(tries);
  }
}
