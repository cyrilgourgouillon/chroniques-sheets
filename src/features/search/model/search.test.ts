import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import { fuzzyScore, normalized, sentenceContaining } from './search';

describe('search', () => {
  test('ignores accents and case', () => {
    assert.equal(normalized('  Équipement  '), '  equipement  ');
    assert.equal(fuzzyScore('épée', 'EPEE longue'), 0);
  });

  test('prefers the start of the text, then the start of a word, then the inside of one', () => {
    assert.equal(fuzzyScore('feu', 'Feu grégeois'), 0);
    assert.equal(fuzzyScore('feu', 'Boule de feu'), 1);
    assert.equal(fuzzyScore('feu', 'Affeurage'), 2);
  });

  test('finds nothing for signs alone, unless they are written there', () => {
    assert.equal(fuzzyScore('↑↑', 'Boule de feu'), Infinity);
    assert.equal(fuzzyScore('+1', 'Dague +1'), 1);
  });

  test('accepts words in any order and a slip of the finger', () => {
    assert.equal(fuzzyScore('feu boule', 'Boule de feu'), 3);
    assert.equal(fuzzyScore('bouclierr', 'Bouclier'), 4);
    assert.equal(fuzzyScore('acrobatie', 'Acrobaties'), 0);
  });

  test('requires every word, and is strict with short ones', () => {
    assert.equal(fuzzyScore('bouclier froid', 'Bouclier de feu'), Infinity);
    assert.equal(fuzzyScore('arc', 'Arme'), Infinity);
    assert.equal(fuzzyScore('  ', 'Sortilège'), Infinity);
    assert.equal(fuzzyScore('sort', ''), Infinity);
  });

  test('never takes a small word for a slip of the finger', () => {
    assert.equal(fuzzyScore('all of them', 'Keep the screen allowed'), Infinity);
    assert.equal(fuzzyScore('them', 'The longsword'), Infinity);
    assert.equal(fuzzyScore('lest', 'Les armes'), Infinity);
  });

  test('quotes the sentence that holds the query', () => {
    assert.equal(sentenceContaining('Première phrase. Une porte secrète est dissimulée ici. Fin.', 'porte secrete'), 'Une porte secrète est dissimulée ici.');
    const long = `${'mot '.repeat(60)}trésor ${'mot '.repeat(60)}`;
    assert.match(sentenceContaining(long, 'trésor'), /^….*trésor.*…$/);
    assert.ok(sentenceContaining(long, 'trésor').length < 190);
  });
});
