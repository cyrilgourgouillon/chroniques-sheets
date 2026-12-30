import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { appearanceOf } from './appearance';
import { drawPortrait } from './pixels/portrait';
import { FORMER_RACES, formerSheets } from './test/formerSheets';

/** Taken from Sheets 6.4.4, before the drawing had a package of its own. */
const AS_THEY_WERE: Record<(typeof FORMER_RACES)[number], string> = {
  human: '0352bf5ef8e3e8c5',
  elf: '21bfcde20f3f6500',
  dwarf: 'e94b657603d05e6c',
  halfling: '18d5c6d624468b42',
  gnome: '292ea66117afcc73',
  orc: '20b6f06d08d402dd',
  tiefling: 'd531bbf253ce9d6d',
  dragonborn: 'edc9a764b4eafa69',
};

test('a character made before 6.5.0 keeps their face, to the last pixel', () => {
  for (const race of FORMER_RACES) {
    const hash = createHash('sha256');
    formerSheets(race).forEach((sheet, index) => hash.update(JSON.stringify(drawPortrait(appearanceOf(sheet), { bust: index % 4 === 3 }).pixels)));
    assert.equal(hash.digest('hex').slice(0, 16), AS_THEY_WERE[race], race);
  }
});
