import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { firstLanguage, LANGUAGE_KEY } from './language';

const former = Object.fromEntries((['document', 'navigator', 'localStorage'] as const).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
const give = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
const open = (languages: readonly string[], chosen: string | null = null) => {
  give('document', {});
  give('navigator', { languages });
  give('localStorage', { getItem: (key: string) => (key === LANGUAGE_KEY ? chosen : null) });
  return firstLanguage();
};

afterEach(() => Object.entries(former).forEach(([name, descriptor]) => {
  if (descriptor) Object.defineProperty(globalThis, name, descriptor);
  else delete (globalThis as Record<string, unknown>)[name];
}));

test('speaks the first language of the browser that it knows, and English to anybody else', () => {
  assert.equal(open(['fr-CA', 'en-CA']), 'fr');
  assert.equal(open(['en-US', 'fr']), 'en');
  assert.equal(open(['de-DE', 'FR', 'en']), 'fr');
  assert.equal(open(['de-DE', 'es']), 'en');
  assert.equal(open([]), 'en');
});

test('what was picked in Sheets comes before the browser', () => {
  assert.equal(open(['en-US'], 'fr'), 'fr');
  assert.equal(open(['fr-FR'], 'en'), 'en');
  assert.equal(open(['fr-FR'], 'klingon'), 'fr');
});

test('a browser that keeps nothing still speaks', () => {
  give('document', {});
  give('navigator', { languages: ['en'] });
  give('localStorage', { getItem: () => { throw new Error('refused'); } });
  assert.equal(firstLanguage(), 'en');
});
