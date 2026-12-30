import assert from 'node:assert/strict';
import { test } from 'node:test';
import { updatePreferences } from '@/shared/preferences';
import { AT_REST, drawPortrait } from '@chroniques/portrait';
import { fameOf, readLook } from './avatarLook';
import { FROG_LASTS, spellAt } from './pixels/frog';

test('the portrait shows how the character is doing', () => {
  const health = (current?: string, maximum = '20') => readLook({ points_vie_actuel: current, points_vie_max: maximum }).health;
  assert.deepEqual([health('20'), health('11'), health('10'), health('1'), health('0')], ['well', 'well', 'hurt', 'hurt', 'down']);
  assert.equal(health(undefined), 'well');
  assert.equal(health('3', ''), 'well');
  assert.equal(readLook({ inspiration: 'true' }).inspired, true);
});

test('the frame changes with each tier of play', () => {
  const metals = ['1', '4', '5', '10', '11', '16', '17', '20', 'beaucoup'].map((niveau) => readLook({ niveau }).metal);
  assert.deepEqual(metals, ['bronze', 'bronze', 'silver', 'silver', 'gold', 'gold', 'legend', 'legend', 'bronze']);
});

test('two famous names have something of their legend, and only as whole words', () => {
  assert.deepEqual(['Minsc', 'Vecna l’Archiliche', 'Minscarade', ''].map(fameOf), ['hamster', 'lostEye', null, null]);
  updatePreferences({ plainSheet: true });
  assert.equal(readLook({ nom_personnage: 'Minsc' }).keepsake, null);
  updatePreferences({ plainSheet: false });
  const drawn = (name: string) => drawPortrait(readLook({ nom_personnage: name })).pixels.map(String).join();
  assert.equal(new Set(['Minsc', 'Vecna', 'Isolde'].map(drawn)).size, 3);
});

test('a spell gone wrong leaves a frog in the place of the character, who then comes back', () => {
  const look = readLook({ avatar_race: 'elf' });
  const at = (moment?: number) => drawPortrait(look, { pose: { ...AT_REST, disguise: moment === undefined ? undefined : spellAt(moment) } });
  const [plain, frog, back] = [at(), at(20), at(FROG_LASTS)];
  assert.ok(frog.pixels.filter((pixel, index) => String(pixel) !== String(plain.pixels[index])).length > 400);
  assert.deepEqual(back.pixels, plain.pixels);
});
