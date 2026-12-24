import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { faultIn } from './fault';

const isJson = (text: string) => {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

test('says what is wrong, and on which line', () => {
  const faults: [string, string, number][] = [
    ['{\n  "a": 1\n  "b": 2\n}', 'comma', 2],
    ['{\n  "a": 1,\n}', 'trailing', 2],
    ['[\n  1,\n  2,\n]', 'trailing', 3],
    ['{\n  "a": "Brok\n}', 'string', 2],
    ['{\n  "a" 1\n}', 'colon', 2],
    ['{invalid', 'key', 1],
    ['{\n  "a": ,\n  "b": 2\n}', 'value', 2],
    ['{\n  "a": [1, 2\n}', 'end', 3],
    ['{\n  "a": 1', 'end', 2],
    ['{}\n}', 'extra', 2],
    ['', 'value', 1],
  ];
  faults.forEach(([text, reason, line]) => {
    const fault = faultIn(text);
    assert.deepEqual([fault?.reason, fault?.line], [reason, line], text);
  });
});

test('agrees with the browser on what is JSON, whatever is taken out of a sheet or put in', () => {
  const whole = JSON.stringify(JSON.parse(readFileSync('docs/exemple-personnage.json', 'utf8')), null, 2);
  assert.equal(faultIn(whole), null);
  const text = whole.slice(0, whole.indexOf('"skills"')).slice(-900);
  const pieces = ['', ',', '"', '{', '}', '[', ']', ':', '1', '\\', 'null', '\n', '\t', '-'];
  for (let at = 0; at < 900; at += 7) {
    pieces.forEach((piece) => {
      const changed = `{"x": {"y": [{"z": "é\\u00e9\\n", "n": -1.5e3}, []]}, ${text.slice(at, at + 40)}${piece}`;
      [changed, `${changed}}`, `${changed}]}`].forEach((candidate) => assert.equal(faultIn(candidate) === null, isJson(candidate), candidate));
    });
  }
  const small = '{"a": [1, {"b": null}, "c"], "d": {}, "e": true}';
  for (let at = 0; at <= small.length; at += 1) {
    pieces.forEach((piece) => [0, 1].forEach((removed) => {
      const candidate = small.slice(0, at) + piece + small.slice(at + removed);
      assert.equal(faultIn(candidate) === null, isJson(candidate), candidate);
    }));
  }
});
