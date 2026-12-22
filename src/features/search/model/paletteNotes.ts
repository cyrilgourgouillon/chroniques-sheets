import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import type { PaletteEntry } from './paletteTypes';

const NOTE = /^(?:note|noter|note que|journal)\s*:?\s+(\S.*)$/is;
const LONGEST_ECHO = 60;

/** At the end of the notes, as one more point of their list. */
export function withNote(data: SheetData, note: string): SheetData {
  const notes = fieldText(data.notes).trimEnd();
  const lastLine = notes.split('\n').at(-1) ?? '';
  const separator = /^\s*[-*]\s/.test(lastLine) ? '\n' : '\n\n';
  return { ...data, notes: `${notes ? `${notes}${separator}` : ''}- ${note}` };
}

/** `note Brok nous a trahis`: written down without leaving the page. */
export function noteEntries(input: string): PaletteEntry[] {
  const note = NOTE.exec(input.trim())?.[1].trim();
  if (!note) return [];
  const echo = note.length > LONGEST_ECHO ? `${note.slice(0, LONGEST_ECHO)}…` : note;
  return [{
    key: 'note',
    icon: 'notes',
    kind: t('notes'),
    title: t('paletteAddNote'),
    detail: note,
    rank: 0,
    actions: [{ id: 'apply', label: t('add'), effect: { type: 'change', change: (data) => withNote(data, note), message: t('paletteNoteAdded', { note: echo }) } }],
  }];
}
