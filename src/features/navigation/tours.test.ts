import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_PREFERENCES } from '@/shared/preferences';
import {
  placeCard, scrollPlace, shadesAround, spotlightOn,
} from './placement';
import {
  stepsFor, TOUR_IDS, TOURS, toursFor,
} from './tours';

const DESKTOP = { innerWidth: 1366, innerHeight: 820 };
const PHONE = { innerWidth: 390, innerHeight: 844 };
const CARD = { width: 366, height: 280 };
const box = (left: number, top: number, width: number, height: number) => ({
  left, top, right: left + width, bottom: top + height,
});
const overlaps = (light: ReturnType<typeof spotlightOn>, at: { top: number; left: number }) => at.left < light.left + light.width && at.left + CARD.width > light.left && at.top < light.top + light.height && at.top + CARD.height > light.top;

test('the card goes under what it tells about, over it, or beside it, and never hides it when there is room', () => {
  for (const view of [DESKTOP, PHONE]) {
    for (const target of [box(20, 60, 300, 120), box(20, 700, 300, 60), box(5, 300, 340, 160)]) {
      const light = spotlightOn(target, view);
      const place = placeCard(light, CARD, view);
      assert.equal(overlaps(light, place), false, JSON.stringify({ view, target, place }));
    }
  }
  // As tall as the window: there is only room beside it.
  const drawer = spotlightOn(box(926, 0, 440, 820), DESKTOP);
  assert.equal(overlaps(drawer, placeCard(drawer, CARD, DESKTOP)), false);
});

test('the card and the light stay in the window, whatever they are on', () => {
  for (const view of [DESKTOP, PHONE, { innerWidth: 844, innerHeight: 390 }, { innerWidth: 320, innerHeight: 568 }]) {
    const card = { width: Math.min(CARD.width, view.innerWidth - 24), height: CARD.height };
    for (const target of [box(-50, -400, 2000, 3000), box(0, 0, 40, 40), box(view.innerWidth - 30, view.innerHeight - 30, 200, 200)]) {
      const light = spotlightOn(target, view);
      const { top, left } = placeCard(light, card, view);
      assert.ok(top >= 12 && left >= 12 && top + card.height <= view.innerHeight && left + card.width <= view.innerWidth, JSON.stringify({
        view, target, top, left,
      }));
      assert.ok(light.top >= 0 && light.left >= 0 && light.top + light.height <= view.innerHeight && light.left + light.width <= view.innerWidth);
      // The dark and the light fill the window, without a gap.
      const dark = shadesAround(light, view).reduce((sum, { width, height }) => sum + width * height, 0);
      assert.ok(Math.abs(dark + light.width * light.height - view.innerWidth * view.innerHeight) < 1);
    }
  }
});

test('a part is brought where the card fits under it, and read from its top when it is too tall', () => {
  const view = { head: 57, innerHeight: 820 };
  const place = scrollPlace(150, 280, view);
  assert.ok(place > view.head && place + 150 + 280 + 24 < view.innerHeight);
  assert.ok(scrollPlace(900, 280, view) < view.head + 30);
});

test('the guides speak both languages, briefly, and only of what a character has', () => {
  TOUR_IDS.forEach((id) => {
    const { steps } = TOURS[id];
    assert.ok(steps.length >= 3 && steps.length <= 10, `${id}: ${steps.length} steps`);
    steps.forEach(({ title, text, points = [] }) => {
      [title, text, ...points].forEach(({ fr, en }) => {
        assert.ok(fr && en && fr !== en, fr || en);
        assert.ok(Math.max(fr.length, en.length) <= 150, `too long: ${fr}`);
      });
    });
    // A mouse is never told to tap, nor a finger to right-click.
    assert.ok(stepsFor(id, 'touch', DEFAULT_PREFERENCES).every(({ on, points = [] }) => on !== 'mouse' && points.every((point) => point.on !== 'mouse')));
    // Whatever the hand and the settings, as many steps, and none that goes on for too long.
    for (const hand of ['mouse', 'touch'] as const) {
      for (const isOn of [true, false]) {
        const followed = stepsFor(id, hand, { ...DEFAULT_PREFERENCES, askRollMode: isOn, keyShortcuts: isOn });
        assert.equal(followed.length, stepsFor(id, 'mouse', DEFAULT_PREFERENCES).length, id);
        assert.ok(followed.every(({ points = [] }) => points.length <= 3), id);
      }
    }
  });
  const told = (settings: { askRollMode: boolean; keyShortcuts: boolean }) => (['mouse', 'touch'] as const)
    .map((hand) => JSON.stringify(TOUR_IDS.map((id) => stepsFor(id, hand, { ...DEFAULT_PREFERENCES, ...settings }))));
  // What a setting takes away is not told about.
  const [byMouse, byFinger] = told({ askRollMode: false, keyShortcuts: false });
  assert.doesNotMatch(byMouse, /Au clavier/);
  assert.match(byFinger, /il sert au prochain d20/);
  assert.doesNotMatch(byFinger, /Au toucher, il demande|Deux touches au même endroit/);
  const [byKeyboard, byTap] = told({ askRollMode: true, keyShortcuts: true });
  assert.match(byKeyboard, /Au clavier : V/);
  assert.match(byTap, /Au toucher, il demande/);
  // Without dice on the table, those to click are in the result.
  const about = (animatedDice: boolean) => JSON.stringify(TOUR_IDS.map((id) => stepsFor(id, 'mouse', { ...DEFAULT_PREFERENCES, animatedDice })));
  assert.match(about(true), /Un dé à relancer \? Cliquez dessus dès qu’il s’arrête/);
  assert.match(about(false), /Un dé à relancer \? Cliquez dessus dans le résultat/);
  assert.doesNotMatch(about(false), /halo|dès qu’il s’arrête/);
  const [fighter, wizard] = [{ classe: 'Guerrier', niveau: '20' }, {
    classe: 'Magicien', niveau: '3', sorts_lignes: '1', sort1_nom: 'Projectile magique',
  }];
  assert.deepEqual(TOUR_IDS.filter((id) => !toursFor(fighter).includes(id)), ['magic', 'level']);
  assert.deepEqual(toursFor(wizard), [...TOUR_IDS]);
});
