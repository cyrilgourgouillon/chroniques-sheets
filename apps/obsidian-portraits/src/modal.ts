import {
  MarkdownView, Modal, Notice, type App,
} from 'obsidian';
import { showPixels } from '@chroniques/common/pixels';
import {
  drawPerson, nameIn, portraitFile, RACES, RING_NAMES, RINGS, type PictureOptions,
} from '@chroniques/portrait';
import {
  drawGroup, readGuest, TRADES, type Guest,
} from '@chroniques/portrait/crowd';
import { IMAGES, type Choice } from './choice';
import { takeToVault } from './images';
import { language, say } from './words';

const ANY = '';

interface Source {
  readChosen: () => Choice;
  choose: (changes: Partial<Choice>) => void;
}

/** Eight people at a time. One of them is picked, named, and goes into the note. */
export class DrawModal extends Modal {
  private wanted: { trade: string | null; race: string | null } = { trade: null, race: null };

  private picked: Guest | null = null;

  private group!: HTMLElement;

  private details!: HTMLElement;

  constructor(app: App, private readonly source: Source) {
    super(app);
  }

  private add<Tag extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: Tag, className = '', text = '') {
    const element = this.contentEl.ownerDocument.createElement(tag);
    element.className = className;
    element.textContent = text;
    parent.append(element);
    return element;
  }

  private addList(parent: HTMLElement, label: string, options: readonly (readonly [value: string, name: string])[], value: string, onChange: (value: string) => void) {
    const field = this.add(parent, 'label', '', label);
    const list = this.add(field, 'select', 'dropdown');
    options.forEach(([option, name]) => { this.add(list, 'option', '', name).value = option; });
    list.value = value;
    list.addEventListener('change', () => onChange(list.value));
    return list;
  }

  private addButton(parent: HTMLElement, name: string, onClick: () => void, className = '') {
    const button = this.add(parent, 'button', className, name);
    button.type = 'button';
    button.addEventListener('click', onClick);
    return button;
  }

  private addPicture(parent: HTMLElement, { fields }: Guest, options: PictureOptions = {}) {
    const frame = this.add(parent, 'span', 'chroniques-portraits-picture');
    frame.dataset.kind = options.kind ?? 'portrait';
    showPixels(this.add(frame, 'canvas'), drawPerson(fields, options));
    return frame;
  }

  onOpen() {
    const { titleEl, modalEl, contentEl } = this;
    const speaks = language();
    titleEl.textContent = say('draw');
    modalEl.classList.add('chroniques-portraits-modal');
    contentEl.replaceChildren();
    const search = this.add(contentEl, 'div', 'chroniques-portraits-search');
    this.addList(search, say('trade'), [[ANY, say('anyTrade')], ...TRADES.map(({ value, label }) => [value, label[speaks]] as const)], ANY, (trade) => { this.wanted.trade = trade || null; });
    this.addList(search, say('species'), [[ANY, say('anySpecies')], ...RACES.map((race) => [race.value, nameIn(speaks, race)] as const)], ANY, (race) => { this.wanted.race = race || null; });
    this.addButton(search, say('drawEight'), () => this.draw());
    this.group = this.add(contentEl, 'div', 'chroniques-portraits-group');
    this.group.setAttribute('role', 'radiogroup');
    this.group.setAttribute('aria-label', say('draw'));
    this.details = this.add(contentEl, 'div', 'chroniques-portraits-details');
    this.draw();
    this.addPaste();
  }

  onClose() {
    this.contentEl.replaceChildren();
  }

  private draw() {
    this.show(drawGroup({ ...this.wanted, language: language() }));
  }

  private show(guests: readonly Guest[]) {
    this.group.replaceChildren();
    guests.forEach((guest) => {
      const button = this.addButton(this.group, '', () => this.pick(guest, button));
      button.setAttribute('role', 'radio');
      button.setAttribute('aria-checked', 'false');
      this.addPicture(button, guest);
      const { nom_personnage: name, classe, espece } = guest.fields;
      this.add(button, 'b', '', name || classe);
      this.add(button, 'small', '', espece);
    });
    this.picked = null;
    this.details.replaceChildren();
    this.add(this.details, 'p', 'setting-item-description', say('pick'));
  }

  private pick(guest: Guest, button: HTMLElement) {
    // A name that was typed for somebody else is not theirs.
    this.picked = { ...guest };
    this.group.querySelectorAll('[role="radio"]').forEach((other) => other.setAttribute('aria-checked', String(other === button)));
    const { details, source: { readChosen, choose } } = this;
    details.replaceChildren();
    const token = this.add(details, 'div', 'chroniques-portraits-token');
    const showToken = () => {
      token.replaceChildren();
      if (this.picked) this.addPicture(token, this.picked, { kind: 'token', token: { ring: readChosen().ring } });
    };
    showToken();
    const fields = this.add(details, 'div', 'chroniques-portraits-fields');
    const name = this.add(this.add(fields, 'label', '', say('name')), 'input');
    Object.assign(name, { type: 'text', maxLength: 60, value: guest.fields.nom_personnage ?? '' });
    name.addEventListener('input', () => { this.picked = { ...guest, fields: { ...guest.fields, nom_personnage: name.value } }; });
    this.addList(fields, say('images'), IMAGES.map((images) => [images, say(images)] as const), readChosen().images, (value) => choose({ images: IMAGES.find((images) => images === value) }));
    this.addList(fields, say('ring'), RINGS.map((ring) => [ring, RING_NAMES[ring][language()]] as const), readChosen().ring, (value) => {
      choose({ ring: RINGS.find((ring) => ring === value) });
      showToken();
    });
    const acts = this.add(details, 'div', 'chroniques-portraits-acts');
    this.addButton(acts, say('copy'), () => this.copy());
    const take = this.addButton(acts, say(this.app.workspace.getActiveViewOfType(MarkdownView) ? 'add' : 'save'), () => {
      take.disabled = true;
      this.take().finally(() => { take.disabled = false; });
    }, 'mod-cta');
    // Enter does what one came for.
    name.addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.isComposing) take.click(); });
    details.scrollIntoView({ block: 'nearest' });
  }

  private async take() {
    if (!this.picked) return;
    try {
      const files = await takeToVault(this.app, this.picked, this.source.readChosen());
      this.close();
      new Notice(say('saved', { files: files.join(', ') })); // eslint-disable-line no-new -- that is how Obsidian shows one
    } catch (error) {
      console.error('Chroniques : les images n’ont pas été enregistrées.', error);
      new Notice(say('failed')); // eslint-disable-line no-new
    }
  }

  private async copy() {
    if (!this.picked) return;
    const code = JSON.stringify(portraitFile(this.picked.fields));
    const isCopied = await navigator.clipboard.writeText(code).then(() => true, () => false);
    new Notice(say(isCopied ? 'copied' : 'copyFailed')); // eslint-disable-line no-new
  }

  /** Somebody who was touched up in an application, or who already has a sheet. */
  private addPaste() {
    const box = this.add(this.contentEl, 'details', 'chroniques-portraits-paste');
    this.add(box, 'summary', '', say('paste'));
    this.add(box, 'p', 'setting-item-description', say('pasteHint'));
    const text = this.add(box, 'textarea');
    text.rows = 3;
    text.setAttribute('aria-label', say('paste'));
    const said = this.add(box, 'p', 'chroniques-portraits-refused');
    said.setAttribute('role', 'status');
    text.addEventListener('input', () => {
      const guest = readGuest(text.value, language());
      said.textContent = guest || !text.value.trim() ? '' : say('unreadable');
      if (!guest) return;
      this.show([guest]);
      const button = this.group.querySelector<HTMLElement>('[role="radio"]');
      if (button) this.pick(guest, button);
      text.value = '';
      box.open = false;
    });
  }
}
