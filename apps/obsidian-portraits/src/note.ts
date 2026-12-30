/** The place of a cursor, as the editor of Obsidian tells it. */
export interface Place { line: number; ch: number }

/** The line after the properties of a note, or the first one when it has none. */
export function firstLineAfterProperties(text: string) {
  const lines = text.split('\n').map((line) => line.trimEnd());
  if (lines[0] !== '---') return 0;
  const end = lines.indexOf('---', 1);
  return end < 0 ? 0 : end + 1;
}

/**
 * Where the images go, and what is written there: at the cursor, unless it is still among the properties, where a note
 * that was just opened has it. Anything there would break them. A note that is being read has no cursor: they go to its end.
 */
export function insertionFor(text: string, cursor: Place | null, images: string): { at: Place; text: string } {
  const lines = text.split('\n');
  const end = { line: lines.length - 1, ch: lines[lines.length - 1].length };
  const first = firstLineAfterProperties(text);
  if (!cursor || first >= lines.length) return { at: end, text: text ? `\n${images}` : images };
  return cursor.line >= first ? { at: cursor, text: images } : { at: { line: first, ch: 0 }, text: `${images}\n` };
}

/** Obsidian writes a link the way the vault wants it. An image only shows with a mark in front. */
export const shown = (link: string) => (link.startsWith('!') ? link : `!${link}`);
