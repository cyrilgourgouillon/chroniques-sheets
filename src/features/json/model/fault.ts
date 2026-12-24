export type FaultReason = 'comma' | 'trailing' | 'string' | 'colon' | 'key' | 'value' | 'end' | 'extra';

export interface JsonFault {
  /** Counted from 1, like the editor does. */
  line: number;
  /** Where the caret has to go. */
  position: number;
  reason: FaultReason;
}

const SPACES = /[ \t\r\n]*/y;
// eslint-disable-next-line no-control-regex -- JSON refuses them inside a string
const TOKEN = /"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[\da-fA-F]{4}))*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}[\],:]/y;

/** Reads from there, and says how far. */
function read(pattern: RegExp, text: string, from: number) {
  const reader = new RegExp(pattern);
  reader.lastIndex = from;
  return reader.exec(text)?.[0] ?? '';
}

/** What stops the text from being JSON, if anything. Each browser says it in its own way, in English, and not always with the line. */
export function faultIn(text: string): JsonFault | null {
  const open: string[] = [];
  let expected: 'value' | 'key' | 'colon' | 'next' = 'value';
  /** The branch was opened just before: it may close at once. */
  let isNew = false;
  let end = 0;
  const fault = (reason: FaultReason, position: number): JsonFault => ({ line: text.slice(0, position).split('\n').length, position, reason });

  for (;;) {
    const start = end + read(SPACES, text, end).length;
    if (start >= text.length) {
      if (expected === 'next' && !open.length) return null;
      return fault(open.length ? 'end' : 'value', end);
    }
    const token = read(TOKEN, text, start);
    const closer = open.at(-1) === '{' ? '}' : ']';
    const isCloser = token === '}' || token === ']';
    if (expected === 'next') {
      if (!open.length) return fault('extra', start);
      if (token === ',') {
        expected = closer === '}' ? 'key' : 'value';
        isNew = false;
      } else if (token === closer) open.pop();
      else return isCloser ? fault('end', start) : fault('comma', end);
    } else if (expected === 'colon') {
      if (token !== ':') return fault('colon', end);
      expected = 'value';
      isNew = false;
    } else if (open.length && token === closer && (isNew || text[end - 1] === ',')) {
      if (!isNew) return fault('trailing', end - 1);
      open.pop();
      expected = 'next';
      isNew = false;
    } else if (!token && text[start] === '"') return fault('string', start);
    else if (expected === 'key') {
      if (!token.startsWith('"')) return fault('key', start);
      expected = 'colon';
    } else if (token === '{' || token === '[') {
      open.push(token);
      expected = token === '{' ? 'key' : 'value';
      isNew = true;
    } else if (!token || isCloser || token === ',' || token === ':') return fault('value', start);
    else expected = 'next';
    end = start + token.length;
  }
}
