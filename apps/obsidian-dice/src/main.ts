import { Notice, Plugin } from 'obsidian';
import { readChoice, type Choice } from './choice';
import { lendDice } from './diceRoller';
import { leavePanel, offerInPanel, showInPanel } from './panel';
import { DiceSettings } from './settings';
import { createTable } from './table';
import { say } from './words';
import './styles.css';

/** Shows the dice of the character sheet wherever Dice Roller shows some. */
export default class DicePlugin extends Plugin {
  async onload() {
    const { app, app: { workspace } } = this;
    let chosen = readChoice(await this.loadData());
    const readChosen = () => chosen;
    const table = createTable(() => {
      const { scaler, renderTime } = window.DiceRoller?.data ?? {};
      return { ...chosen, size: scaler || 1, staysMs: Number(renderTime ?? 2000) || 0 };
    });
    const choose = (changes: Partial<Choice>) => {
      chosen = { ...chosen, ...changes };
      showInPanel(app, chosen);
      table.warmUp();
      this.saveData(chosen).catch((error: unknown) => console.error('Chroniques : le choix des dés n’a pas été gardé.', error));
    };

    let takeBack: (() => void) | null = null;
    const lend = () => {
      takeBack?.();
      takeBack = null;
      if (!window.DiceRoller) return undefined;
      takeBack = lendDice(window.DiceRoller, table.throwDie);
      if (!takeBack) return new Notice(say('changed'));
      return undefined;
    };
    const offer = () => offerInPanel(app, readChosen, choose);

    this.addSettingTab(new DiceSettings(app, this, { readChosen, choose, table }));
    // Dice Roller may start after this plugin, or start again after an update.
    this.registerEvent(workspace.on('dice-roller:loaded', lend));
    this.registerEvent(workspace.on('layout-change', offer));
    workspace.onLayoutReady(() => {
      lend();
      offer();
      table.warmUp();
    });
    this.register(() => {
      takeBack?.();
      table.destroy();
      leavePanel(app);
    });
  }
}
