import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawGuest } from '@chroniques/portrait/crowd';
import {
  BLANK_POSTER, readSomebody, settle, type Somebody,
} from './people';
import { drawPaper, posterWords } from './poster';

const bandit = (isFeminine: boolean, name = ''): Somebody => {
  const one = settle(drawGuest({
    trade: 'bandit', race: 'human', isFeminine, language: 'fr',
  }));
  return { ...one, fields: { ...one.fields, nom_personnage: name } };
};

test('a poster speaks of them as they are', () => {
  const words = (one: Somebody, cause: 'any' | 'alive' | 'missing') => {
    const { title, note } = posterWords(one, { ...BLANK_POSTER, cause }, 'fr');
    return `${title}, ${note}`;
  };
  assert.deepEqual([words(bandit(true), 'any'), words(bandit(false), 'any')], ['Recherchée, Morte ou vive', 'Recherché, Mort ou vif']);
  assert.equal(words(bandit(true), 'missing'), 'Disparue, L’avez-vous vue ?');
  // Without a name their trade is written large: it is not said twice.
  assert.deepEqual([posterWords(bandit(true), BLANK_POSTER, 'fr')].map(({ name, who }) => [name, who]), [['Bandite', 'Humaine']]);
  assert.deepEqual([posterWords(bandit(true, 'Lys'), BLANK_POSTER, 'fr')].map(({ name, who }) => [name, who]), [['Lys', 'Bandite, Humaine']]);
});

test('what is written on a poster stays with them, and a blank one is not kept', () => {
  const poster = { cause: 'missing', reason: 'Parti chercher du sel.', reward: '10 po' } as const;
  const one = { ...bandit(false, 'Tavin'), poster };
  assert.deepEqual(readSomebody(JSON.parse(JSON.stringify(one)))?.poster, poster);
  assert.equal('poster' in (readSomebody({ ...one, poster: BLANK_POSTER }) ?? {}), false);
  assert.deepEqual(readSomebody({ ...one, poster: { cause: 'toString', reason: 7, reward: 'x'.repeat(200) } })?.poster, { ...BLANK_POSTER, reward: 'x'.repeat(40) });
});

test('the paper is torn on every side, and whole in the middle', () => {
  const paper = drawPaper();
  assert.deepEqual([paper.at(0, 40), paper.at(paper.width - 1, 40), paper.at(60, 0), paper.at(60, paper.height - 1)], [null, null, null, null]);
  assert.ok(Array.from({ length: 90 }, (_, step) => paper.at(15 + step, 80)).every(Boolean));
});
