import assert from 'node:assert/strict';
import test from 'node:test';
import { canShowRawJsonEditor, DESKTOP_JSON_MIN_WIDTH } from './desktopJsonAccess';

test('shows the raw JSON editor only at the desktop breakpoint', () => {
  assert.equal(canShowRawJsonEditor(DESKTOP_JSON_MIN_WIDTH - 1), false);
  assert.equal(canShowRawJsonEditor(DESKTOP_JSON_MIN_WIDTH), true);
  assert.equal(canShowRawJsonEditor(DESKTOP_JSON_MIN_WIDTH + 1), true);
});
