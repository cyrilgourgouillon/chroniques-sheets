import {
  MarkdownView, normalizePath, type App, type TFile,
} from 'obsidian';
import { fileNameOf } from '@chroniques/common';
import { pngOf } from '@chroniques/common/pixels';
import { drawPerson, type Kind } from '@chroniques/portrait';
import type { Guest } from '@chroniques/portrait/crowd';
import type { Choice, Images } from './choice';
import { insertionFor, shown } from './note';
import { say } from './words';

type ImageKind = Exclude<Kind, 'bust'>;
const KINDS: Record<Images, readonly ImageKind[]> = { both: ['portrait', 'token'], portrait: ['portrait'], token: ['token'] };
/** A whole share of the image: its pixels stay square. */
const WIDTHS: Record<ImageKind, string> = { portrait: '256', token: '128' };

/** A path that is still free. In a folder of the player's choice, or else where Obsidian keeps the attachments. */
async function pathFor(app: App, name: string, place: string, note: TFile | null) {
  if (!place) return app.fileManager.getAvailablePathForAttachment(`${name}.png`, note?.path);
  let path = `${place}/${name}.png`;
  for (let copy = 2; app.vault.getAbstractFileByPath(path); copy += 1) path = `${place}/${name}-${copy}.png`;
  return path;
}

/** The images of somebody, in the vault, then in the note that is open. Gives back their names. */
export async function takeToVault(app: App, { fields }: Guest, choice: Choice): Promise<string[]> {
  const view = app.workspace.getActiveViewOfType(MarkdownView);
  const note = view?.file ?? null;
  const base = fileNameOf(fields.nom_personnage?.trim() || fields.classe || '', 'portrait');
  const place = choice.folder && normalizePath(choice.folder);
  if (place && !app.vault.getAbstractFileByPath(place)) await app.vault.createFolder(place);
  const saved = await Promise.all(KINDS[choice.images].map(async (kind): Promise<readonly [ImageKind, TFile]> => {
    const image = await pngOf(drawPerson(fields, { kind, token: { ring: choice.ring } }));
    const path = await pathFor(app, kind === 'token' ? `${base}-${say('tokenSuffix')}` : base, place, note);
    return [kind, await app.vault.createBinary(path, await image.arrayBuffer())];
  }));
  if (view && note) {
    const { editor } = view;
    // Both are in the vault. The note shows the larger one.
    const [[kind, file]] = saved;
    const link = shown(app.fileManager.generateMarkdownLink(file, note.path, '', WIDTHS[kind]));
    const { at, text } = insertionFor(editor.getValue(), view.getMode() === 'preview' ? null : editor.getCursor(), link);
    editor.replaceRange(text, at);
    if (choice.hasProperties) {
      // Obsidian writes them in the file: what was just typed has to be there first.
      await view.save();
      await app.fileManager.processFrontMatter(note, (properties) => { saved.forEach(([name, { path }]) => Object.assign(properties, { [name]: `[[${path}]]` })); });
    }
  }
  return saved.map(([, { name }]) => name);
}
