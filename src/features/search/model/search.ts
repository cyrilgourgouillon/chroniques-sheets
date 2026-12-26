import { normalized } from '../../../shared/utils/normalized';

export { normalized };

export const wordsOf = (value: string) => normalized(value).split(/[^a-z0-9]+/).filter(Boolean);

function editDistance(left: string, right: string) {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= right.length; column += 1) {
      current[column] = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[right.length];
}

/** What is said between two words that matter. Not `des`: without its accent, it is also what one throws. */
const SMALL_WORDS = new Set(['le', 'la', 'les', 'l', 'un', 'une', 'du', 'de', 'd', 'a', 'au', 'mon', 'ma', 'mes', 'et', 'the', 'an', 'my', 'of', 'to', 'and']);

/** 0 for the start of the text, 1 for the start of a word, 2 inside one, then more as letters differ. Infinity without a match. */
export function fuzzyScore(query: string, candidate: unknown) {
  const needle = normalized(query).trim();
  const haystack = normalized(candidate);
  if (!needle || !haystack) return Infinity;
  const position = haystack.indexOf(needle);
  if (position === 0) return 0;
  if (position > 0) return /[a-z0-9]/.test(haystack[position - 1]) ? 2 : 1;

  const words = wordsOf(haystack);
  const said = wordsOf(needle);
  const meant = said.filter((word) => !SMALL_WORDS.has(word));
  const tokens = meant.length ? meant : said;
  // Nothing but signs: there is no word in it to be close to.
  if (!tokens.length) return Infinity;
  let total = 0;
  for (const token of tokens) {
    const best = words.reduce((closest, word) => {
      if (word.startsWith(token)) return 0;
      if (word.includes(token)) return Math.min(closest, 1);
      // A slip on a short word would match half of the sheet, and hardly anybody slips on the first letter: `soins` are no coins.
      // Nor is a small word ever what was meant: `them` is not `the`.
      const couldBeMeant = !SMALL_WORDS.has(word) && Math.abs(word.length - token.length) <= 2 && token.length > 3 && word[0] === token[0];
      return couldBeMeant ? Math.min(closest, editDistance(token, word)) : closest;
    }, Infinity);
    if (best > (token.length <= 5 ? 1 : 2)) return Infinity;
    total += best;
  }
  return total + 3;
}

/** The sentence of a long text that holds the query, shortened around it. */
export function sentenceContaining(text: string, query: string) {
  const needle = normalized(query).trim();
  const sentence = text.split(/(?<=[.!?])\s+|\n+/u).find((part) => normalized(part).includes(needle))?.trim() || text.trim();
  if (sentence.length <= 180) return sentence;
  const matchIndex = normalized(sentence).indexOf(needle);
  const start = Math.max(0, Math.min(matchIndex - 70, sentence.length - 177));
  return `${start > 0 ? '…' : ''}${sentence.slice(start, start + 177).trim()}${start + 177 < sentence.length ? '…' : ''}`;
}
