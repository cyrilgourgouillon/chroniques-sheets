import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  COIN_TYPES, exchangeCoins, groupable, payFrom, purseValue, readPurse, withPurse, type Purse,
} from './currency';

const purse = (coins: Partial<Purse>): Purse => ({
  pc: 0, pa: 0, pe: 0, po: 0, pp: 0, ...coins,
});

test('pays with the coins asked for, then breaks a bigger one', () => {
  assert.deepEqual(payFrom(purse({ po: 12, pp: 2 }), 'po', 5), purse({ po: 7, pp: 2 }));
  assert.deepEqual(payFrom(purse({ po: 3, pp: 2 }), 'po', 5), purse({ po: 8, pp: 1 }));
  assert.deepEqual(payFrom(purse({ pp: 1 }), 'pc', 1), purse({ po: 9, pa: 9, pc: 9 }));
  // Electrum is spent, never given back.
  assert.deepEqual(payFrom(purse({ pe: 1 }), 'pa', 1), purse({ pa: 4 }));
});

test('gathers smaller coins when there is nothing left to break', () => {
  assert.deepEqual(payFrom(purse({
    po: 1, pe: 1, pa: 12, pc: 40,
  }), 'po', 3), purse({ pa: 0, pc: 10 }));
});

test('refuses to pay more than the purse is worth', () => {
  assert.equal(payFrom(purse({ po: 3, pa: 19 }), 'po', 5), null);
  assert.deepEqual(payFrom(purse({ po: 3, pa: 20 }), 'po', 5), purse({}));
});

test('never makes or loses money, whatever is paid', () => {
  const counts = [0, 1, 3, 11];
  const every = COIN_TYPES.reduce<Partial<Purse>[]>((purses, coin) => purses.flatMap((coins) => counts.map((count) => ({ ...coins, [coin]: count }))), [{}]);
  for (const before of every.map(purse)) {
    for (const coin of COIN_TYPES) {
      for (const amount of [1, 4, 17]) {
        const after = payFrom(before, coin, amount);
        const price = amount * purseValue(purse({ [coin]: 1 }));
        if (!after) assert.ok(purseValue(before) < price);
        else {
          assert.equal(purseValue(after), purseValue(before) - price);
          assert.ok(COIN_TYPES.every((type) => after[type] >= 0 && Number.isInteger(after[type])));
        }
      }
    }
  }
});

test('exchanges coins of the same worth, in whole coins only', () => {
  assert.deepEqual(exchangeCoins(purse({ pp: 1 }), 'pp', 1, 'po'), purse({ po: 10 }));
  assert.deepEqual(exchangeCoins(purse({ po: 34 }), 'po', 30, 'pp'), purse({ po: 4, pp: 3 }));
  assert.equal(exchangeCoins(purse({ po: 34 }), 'po', 5, 'pp'), null);
  assert.equal(exchangeCoins(purse({ po: 4 }), 'po', 10, 'pp'), null);
  assert.equal(groupable(purse({ po: 34 }), 'pp', 'po'), 30);
});

test('writes only the coins that changed', () => {
  assert.deepEqual(readPurse({ po: '12', pa: '', pc: '-4' }), purse({ po: 12 }));
  assert.deepEqual(withPurse({ po: '12', pa: '' }, purse({ po: 7 })), { po: '7', pa: '' });
});
