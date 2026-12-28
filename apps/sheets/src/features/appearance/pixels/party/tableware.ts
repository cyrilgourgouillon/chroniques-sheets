import { drawRows } from '@chroniques/dice-3d/pixels';
import { INK } from '../layers';

export const TABLEWARE: Record<string, string> = {
  o: INK, w: '#fff3dc', f: '#ffffff', m: '#8a5638', s: '#b87a4e', b: '#5f86a8', n: '#416383', c: '#c9793a', l: '#eba95a', h: '#ffd592', y: '#ffd35a', d: '#e0982f', r: '#c8424a', R: '#8f2a3a', p: '#ef7a72', g: '#6f9f4a', k: '#efe2c4', K: '#cbb58e', t: '#d98a4a', T: '#a85a34',
};
/** With its handle, as wide as a fist. */
export const MUG = drawRows([
  '.owfwo...',
  'owfwfwo..',
  'osmssmooo',
  'osmssmo.o',
  'obbbbbo.o',
  'osmssmooo',
  'osmssmo..',
  '.ooooo...',
], TABLEWARE);
