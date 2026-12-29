import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PARTY_SIGHTS, type PartySight } from '@/features/appearance/pixels/sights';
import { startFight, withInspiration } from '@/features/character/model';
import { withCompanion } from '@/shared/sheet/companions';
import type { SheetData } from '@/shared/sheet/types';
import { momentOf, whereabouts } from './whereabouts';

const SHEET: SheetData = {
  nom_personnage: 'Kaela', points_vie_max: '40', points_vie_actuel: '30', des_vie: '5',
};
const withFriends = (sheet: SheetData, count: number) => Array.from({ length: count }, (_, index) => ({ nom_personnage: `Ami ${index}` })).reduce(withCompanion, sheet);
const [JUNE, JANUARY] = [5, 0];
const placeOf = (sheet: SheetData, { nights = 0, known = [], month = JUNE }: { nights?: number; known?: readonly PartySight[]; month?: number } = {}) => whereabouts(sheet, { moment: momentOf(sheet, nights), isKnown: (place) => known.includes(place), month });
/** How often each place comes, over many nights. */
const shareOf = (place: PartySight, sheet: SheetData, options: { known?: readonly PartySight[]; month?: number }) => Array.from({ length: 900 }, (_, nights) => placeOf(sheet, { ...options, nights })).filter((one) => one === place).length / 900;

const wounded = { ...SHEET, points_vie_actuel: '20' };
const radiant = withInspiration({ ...SHEET, points_vie_actuel: '40' }, true);

test('what the character goes through leads somewhere, and the first time is never missed', () => {
  for (let nights = 0; nights < 40; nights += 1) {
    assert.equal(placeOf(withFriends(SHEET, 2), { nights }), null);
    assert.equal(placeOf(withFriends(wounded, 2), { nights }), 'bivouac');
    assert.equal(placeOf(withFriends(radiant, 2), { nights }), 'village');
    assert.equal(placeOf(withFriends(startFight(SHEET), 2), { nights }), 'dungeon');
    assert.equal(placeOf(withFriends(startFight(SHEET), 4), { nights }), 'peak');
    assert.equal(placeOf(withFriends({ ...SHEET, jeu_de_des: 'frost' }, 1), { nights }), 'snow');
    assert.equal(placeOf(withFriends({ ...SHEET, epuisement: '1' }, 1), { nights }), 'baths');
    assert.equal(placeOf(withFriends({ ...SHEET, jeu_de_des: 'eclipse' }, 1), { nights }), 'totality');
  }
});

test('nobody goes anywhere alone, and a fight comes before everything else', () => {
  for (const sheet of [wounded, radiant, startFight(SHEET), { ...SHEET, jeu_de_des: 'frost' }, { ...SHEET, epuisement: '2' }]) assert.equal(placeOf(sheet, { month: JANUARY }), null);
  assert.equal(placeOf(withFriends(startFight({ ...wounded, epuisement: '3', jeu_de_des: 'eclipse' }), 2)), 'dungeon');
  // A sheet that says nothing of its points says nothing of a wound either.
  assert.equal(placeOf(withFriends({ nom_personnage: 'Kaela' }, 1)), null);
});

test('once seen, a place becomes rare, but a fight never goes unnoticed', () => {
  const known = PARTY_SIGHTS;
  const camp = shareOf('bivouac', withFriends(wounded, 2), { known });
  assert.ok(camp > 0.25 && camp < 0.42, `${camp}`);
  assert.equal(shareOf('dungeon', withFriends(startFight(SHEET), 2), { known }), 1);
  const [peak, dungeon] = (['peak', 'dungeon'] as const).map((place) => shareOf(place, withFriends(startFight(SHEET), 5), { known }));
  assert.ok(peak > 0.4 && peak < 0.6 && Math.abs(peak + dungeon - 1) < 1e-9, `${peak} ${dungeon}`);
});

test('it snows on some winter evenings, never in June', () => {
  const winter = shareOf('snow', withFriends(SHEET, 1), { month: JANUARY });
  assert.ok(winter > 0.18 && winter < 0.32, `${winter}`);
  assert.equal(shareOf('snow', withFriends(SHEET, 1), {}), 0);
});

test('the window opened again shows the same place, until something happens', () => {
  const sheet = withFriends(SHEET, 1);
  assert.equal(momentOf(sheet, 3), momentOf({ ...sheet, notes: 'Rien de neuf' }, 3));
  const changes: SheetData[] = [{ ...sheet, points_vie_actuel: '29' }, { ...sheet, px: '300' }, withFriends(sheet, 3), startFight(sheet), { ...sheet, epuisement: '1' }, { ...sheet, jeu_de_des: 'frost' }];
  for (const changed of changes) assert.notEqual(momentOf(sheet, 3), momentOf(changed, 3));
  assert.notEqual(momentOf(sheet, 3), momentOf(sheet, 4));
});
