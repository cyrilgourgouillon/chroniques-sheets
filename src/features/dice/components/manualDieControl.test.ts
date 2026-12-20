import assert from 'node:assert/strict';
import { test } from 'node:test';
import { installDom } from '@/test/dom';
import { createManualDieControl } from './manualDieControl';

const browser = installDom();

interface Point {
  x: number;
  y: number;
}

function createControl(pointerType = 'touch') {
  const throws: [Point, Point][] = [];
  const button = createManualDieControl('Lancer un d6', 'd6', {
    start: () => {},
    move: () => {},
    reset: () => {},
    throwDie: (offset, direction) => throws.push([offset, direction]),
  });
  button.setPointerCapture = () => {};
  const pointer = (type: string, x = 0, y = 0) => {
    button.dispatchEvent(new browser.PointerEvent(type, {
      pointerId: 1, pointerType, isPrimary: true, clientX: x, clientY: y,
    }));
  };
  return { pointer, throws };
}

test('keeps the outward direction when the finger returns before release', () => {
  const { pointer, throws } = createControl();
  pointer('pointerdown');
  pointer('pointermove', 34, -10);
  pointer('pointermove', 72, -24);
  pointer('pointermove', 43, -16);
  pointer('pointermove', -80, 30);
  pointer('pointerup', -90, 32);
  assert.deepEqual(throws, [[{ x: 72, y: -24 }, { x: 72, y: -24 }]]);
});

test('uses the drag direction despite an opposite release position', () => {
  const { pointer, throws } = createControl();
  pointer('pointerdown');
  pointer('pointermove', 12, 5);
  pointer('pointermove', -36, -12);
  pointer('pointerup', 20, 40);
  assert.deepEqual(throws, [[{ x: -36, y: -12 }, { x: -48, y: -17 }]]);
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
  assert.deepEqual(throws, [[{ x: -24, y: 0 }, { x: 48, y: -12 }]]);
});

test('does not treat a displaced release or a cancelled drag as a throw', () => {
  const { pointer, throws } = createControl();
  pointer('pointerdown');
  pointer('pointerup', 24, 20);
  pointer('pointerdown');
  pointer('pointermove', 40, 10);
  pointer('pointercancel');
  pointer('pointerup', 40, 10);
  assert.deepEqual(throws, []);
});
