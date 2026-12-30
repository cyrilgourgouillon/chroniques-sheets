import type { Language } from '@chroniques/portrait';

/** Obsidian keeps its language here, and nothing at all for English. */
export const language = (): Language => (localStorage.getItem('language') === 'fr' ? 'fr' : 'en');

const WORDS = {
  draw: { fr: 'Tirer un PNJ', en: 'Draw an NPC' },
  trade: { fr: 'Métier', en: 'Trade' },
  species: { fr: 'Espèce', en: 'Species' },
  anyTrade: { fr: 'Tous les métiers', en: 'Any trade' },
  anySpecies: { fr: 'Toutes les espèces', en: 'Any species' },
  drawEight: { fr: 'Tirer huit personnes', en: 'Draw eight people' },
  pick: { fr: 'Choisissez quelqu’un pour l’ajouter à la note.', en: 'Pick somebody to add them to the note.' },
  name: { fr: 'Son nom', en: 'Their name' },
  ring: { fr: 'Anneau du jeton', en: 'Ring of the token' },
  images: { fr: 'Images', en: 'Images' },
  portrait: { fr: 'Portrait', en: 'Portrait' },
  token: { fr: 'Jeton', en: 'Token' },
  both: { fr: 'Portrait et jeton', en: 'Portrait and token' },
  add: { fr: 'Ajouter à la note', en: 'Add to the note' },
  save: { fr: 'Enregistrer les images', en: 'Save the images' },
  copy: { fr: 'Copier pour retoucher', en: 'Copy to touch up' },
  copied: { fr: 'Copié. Collez-le dans Chroniques Portraits, avec « Importer ».', en: 'Copied. Paste it in Chroniques Portraits, with “Import”.' },
  copyFailed: { fr: 'La copie a été refusée.', en: 'The copy was refused.' },
  paste: { fr: 'Coller un portrait', en: 'Paste a portrait' },
  pasteHint: { fr: 'Copié depuis Chroniques Portraits ou Chroniques Sheets.', en: 'Copied from Chroniques Portraits or Chroniques Sheets.' },
  unreadable: { fr: 'Ce n’est ni un portrait ni une fiche.', en: 'This is neither a portrait nor a sheet.' },
  saved: { fr: 'Enregistré : {files}', en: 'Saved: {files}' },
  failed: { fr: 'Les images n’ont pas pu être enregistrées.', en: 'The images could not be saved.' },
  tokenSuffix: { fr: 'jeton', en: 'token' },
  folder: { fr: 'Dossier des images', en: 'Folder of the images' },
  folderHint: { fr: 'Vide, elles vont avec les autres pièces jointes, là où Obsidian les range.', en: 'Left empty, they go with the other attachments, where Obsidian puts them.' },
  properties: { fr: 'Écrire aussi dans les propriétés', en: 'Write in the properties too' },
  propertiesHint: {
    fr: 'Ajoute « portrait » et « token » en tête de la note. D’autres plugins, comme Portrait Stage pour Atlas VTT, y cherchent leurs images.',
    en: 'Adds “portrait” and “token” at the top of the note. Other plugins, such as Portrait Stage for Atlas VTT, look for their images there.',
  },
} as const;

export const say = (word: keyof typeof WORDS, values: Record<string, string> = {}) => WORDS[word][language()].replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token);
