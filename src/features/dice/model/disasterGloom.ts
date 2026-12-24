import type { DiceSetId } from './diceSets';

/** What darkens the page while a natural 1 plays its scene. The Gems are not here: their storm brings its own sky. */
export const DISASTER_GLOOM: Partial<Record<DiceSetId, string>> = {
  ember: 'rgb(14 9 8 / .76)',
  dragon: 'rgb(16 12 9 / .74)',
  obsidian: 'rgb(9 7 15 / .8)',
  bone: 'rgb(19 15 12 / .74)',
  frost: 'rgb(7 14 26 / .74)',
  night: 'rgb(2 3 14 / .88)',
  steel: 'rgb(12 14 18 / .76)',
  fate: 'rgb(14 10 17 / .8)',
  code: 'rgb(2 8 5 / .84)',
  billiards: 'rgb(7 15 12 / .74)',
  glass: 'rgb(9 7 15 / .8)',
  pixels: 'rgb(12 9 21 / .7)',
  paper: 'rgb(16 16 22 / .68)',
  phylactery: 'rgb(6 13 10 / .84)',
  opal: 'rgb(20 22 26 / .66)',
  kintsugi: 'rgb(13 17 16 / .76)',
  jelly: 'rgb(9 16 8 / .74)',
  forgotten: 'rgb(10 8 7 / .84)',
  eclipse: 'rgb(14 6 12 / .66)',
};
