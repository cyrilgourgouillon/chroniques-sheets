import {
  PluginSettingTab, Setting, type App, type Plugin,
} from 'obsidian';
import type { Choice } from './choice';
import { say } from './words';

/** Where the images go. The rest is chosen with each of them. */
export class PortraitSettings extends PluginSettingTab {
  constructor(app: App, plugin: Plugin, private readonly source: { readChosen: () => Choice; choose: (changes: Partial<Choice>) => void }) {
    super(app, plugin);
  }

  display() {
    const { containerEl, source: { readChosen, choose } } = this;
    containerEl.replaceChildren();
    new Setting(containerEl).setName(say('folder')).setDesc(say('folderHint')).addText((text) => {
      text.setPlaceholder('PNJ/Portraits').setValue(readChosen().folder).onChange((folder) => choose({ folder: folder.trim() }));
    });
    new Setting(containerEl).setName(say('properties')).setDesc(say('propertiesHint')).addToggle((toggle) => {
      toggle.setValue(readChosen().hasProperties).onChange((hasProperties) => choose({ hasProperties }));
    });
  }
}
