import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { createManualDieControl, type DieRelease } from './manualDieControl';

const { window: browser } = new JSDOM();
globalThis.document = browser.document;

function createControl(pointerType = 'touch') {
  const releases: DieRelease[] = [];
  let clock = 1000;
  const button = createManualDieControl('Lancer un d6', {
    start: () => {},
    move: () => {},
    reset: () => {},
    throwDie: (release) => releases.push(release),
  });
  button.setPointerCapture = () => {};
  const pointer = (type: string, x = 0, y = 0, elapsed = 16) => {
    const event = new browser.PointerEvent(type, {
      pointerId: 1, pointerType, isPrimary: true, clientX: x, clientY: y,
    });
    clock += elapsed;
    Object.defineProperty(event, 'timeStamp', { value: clock });
    button.dispatchEvent(event);
  };
  return {
    button, pointer, releases, throws: () => releases.map(({ offset, direction }) => [offset, direction]),
  };
}

test('names the control for assistive technology without writing over the die', () => {
  const { button } = createControl();
  assert.equal(button.getAttribute('aria-label'), 'Lancer un d6');
  assert.equal(button.textContent, '');
  assert.equal(button.title, '');
});

test('keeps the outward direction when the finger returns before release', () => {
  const { pointer, throws } = createControl();
  pointer('pointerdown');
  pointer('pointermove', 34, -10);
  pointer('pointermove', 72, -24);
  pointer('pointermove', 43, -16);
  pointer('pointermove', -80, 30);
  pointer('pointerup', -90, 32);
  assert.deepEqual(throws(), [[{ x: 72, y: -24 }, { x: 72, y: -24 }]]);
});

test('uses the drag direction despite an opposite release position', () => {
  const { pointer, throws } = createControl();
  pointer('pointerdown');
  pointer('pointermove', 12, 5);
  pointer('pointermove', -36, -12);
  pointer('pointerup', 20, 40);
  assert.deepEqual(throws(), [[{ x: -36, y: -12 }, { x: -48, y: -17 }]]);
});

test('averages the forward stroke after a backswing and ignores trackpad lift-off recoil', () => {
  const { pointer, throws } = createControl('mouse');
  pointer('pointerdown');
  pointer('pointermove', -40, 8);
  pointer('pointermove', -72, 12);
  pointer('pointermove', -61, 6);
  pointer('pointermove', -46, 1);
  pointer('pointermove', -31, -3);
  pointer('pointermove', -24, 0);
  pointer('pointermove', -25, 1);
  pointer('pointermove', -27, 2);
  pointer('pointermove', -29, 2);
  pointer('pointerup', -31, 2);
  assert.deepEqual(throws(), [[{ x: -24, y: 0 }, { x: 48, y: -12 }]]);
});

test('does not treat a displaced release or a cancelled drag as a throw', () => {
  const { pointer, throws } = createControl();
  pointer('pointerdown');
  pointer('pointerup', 24, 20);
  pointer('pointerdown');
  pointer('pointermove', 40, 10);
  pointer('pointercancel');
  pointer('pointerup', 40, 10);
  assert.deepEqual(throws(), []);
});

test('throws at the speed of the gesture, not at its length', () => {
  const flick = createControl();
  flick.pointer('pointerdown');
  for (let step = 1; step <= 4; step += 1) flick.pointer('pointermove', step * 20, 0, 10);
  flick.pointer('pointerup', 80, 0, 4);

  const drag = createControl();
  drag.pointer('pointerdown');
  for (let step = 1; step <= 20; step += 1) drag.pointer('pointermove', step * 15, 0, 100);
  drag.pointer('pointerup', 300, 0, 4);

  assert.equal(flick.releases[0].speed, 2000);
  assert.equal(drag.releases[0].speed, 150);
});

test('lets the die drop when the hand stops before letting go', () => {
  const { pointer, releases } = createControl();
  pointer('pointerdown');
  for (let step = 1; step <= 5; step += 1) pointer('pointermove', step * 40, 0, 10);
  pointer('pointerup', 200, 0, 1500);
  assert.equal(releases[0].speed, 0);
});

test('leaves the speed to the throw when a die is activated from the keyboard', () => {
  const { button, releases } = createControl();
  button.click();
  assert.deepEqual(releases, [{ offset: { x: 0, y: 0 }, direction: { x: 0, y: 0 } }]);
});
