import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lendDice } from './diceRoller';
import { version } from '../package.json';
import manifest from '../public/manifest.json';

test('the installable plugin carries its own version', () => {
  assert.equal(manifest.id, 'chroniques-des');
  assert.equal(manifest.version, version);
});

test('Dice Roller supplies one value even if drawing fails, and retains unsupported rolls', async () => {
  let draws = 0;
  class Die {
    shouldRender = true;

    faces = { min: 1, max: 20 };

    canRender() { return this.shouldRender; }

    getValueSync() {
      draws += 1;
      return this.faces.max - 3;
    }

    async getValue() {
      return Math.min(9, this.faces.max);
    }
  }
  const die = new Die();
  const roller = { getRoller: () => ({ children: [die] }) };
  const check = async (shown: boolean) => {
    const restore = lendDice(roller, async (request) => {
      assert.equal(request.sides, 20);
      assert.equal(request.value, 17);
      assert.equal(request.value, 17);
      return shown;
    });
    assert.ok(restore);
    assert.equal(await die.getValue(), 17);
    die.faces.max = 3;
    assert.equal(await die.getValue(), 3);
    restore();
    die.faces.max = 20;
    assert.equal(await die.getValue(), 9);
  };
  await check(true);
  await check(false);
  const decline = lendDice(roller, async () => false);
  assert.equal(await die.getValue(), 9);
  decline?.();
  assert.equal(draws, 2);
});
