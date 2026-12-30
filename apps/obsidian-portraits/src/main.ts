import { Plugin } from 'obsidian';
import { readChoice, type Choice } from './choice';
import { DrawModal } from './modal';
import { PortraitSettings } from './settings';
import { say } from './words';
import './styles.css';

/** Faces and tokens for whoever the players meet, without leaving the note. */
export default class PortraitsPlugin extends Plugin {
  async onload() {
    let chosen = readChoice(await this.loadData());
    const source = {
      readChosen: () => chosen,
      choose: (changes: Partial<Choice>) => {
        chosen = { ...chosen, ...changes };
        this.saveData(chosen).catch((error: unknown) => console.error('Chroniques : les réglages n’ont pas été gardés.', error));
      },
    };
    const open = () => new DrawModal(this.app, source).open();
    this.addCommand({ id: 'draw', name: say('draw'), callback: open });
    this.addRibbonIcon('venetian-mask', say('draw'), open);
    this.addSettingTab(new PortraitSettings(this.app, this, source));
  }
}
