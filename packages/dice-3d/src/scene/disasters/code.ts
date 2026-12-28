import { NearestFilter } from 'three';
import { between, clamp01 } from '../criticalEffect';
import { paintTexture } from '../textures';
import { COLUMNS, paintColumn, SIGNS } from '../triumphs/code';
import type { Triumph } from '../triumphs/theatre';
import { roomFor } from './mishaps';

/** The rain freezes, the picture jumps, and what everybody dreads comes up. */
const [FREEZES, JUMPS, FAILS, ADDS] = [0.85, 1, 1.2, 2.45];
const FRAMES_A_SECOND = 15;
const BLUE = 0x0b52c4;

const WORDS = {
  fr: ['Votre aventure a rencontré un problème.', 'Le d20 a renvoyé 1.', 'Code d’arrêt : ECHEC_CRITIQUE', 'Nous cherchons un coupable…'],
  en: ['Your adventure ran into a problem.', 'The d20 returned 1.', 'Stop code: CRITICAL_FAILURE', 'We are looking for somebody to blame…'],
} as const;

/** How wide the notice is for its height. */
const SHAPE = 1024 / 560;
const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const paintNotice = (words: readonly string[]) => paintTexture(1024, (context, radius) => {
  const top = -280;
  context.fillStyle = '#ffffff';
  context.textBaseline = 'alphabetic';
  context.font = `400 172px ${FONT}`;
  context.fillText(':(', -radius + 14, top + 168);
  words.forEach((line, index) => {
    context.font = `${index === 1 ? 600 : 400} ${[46, 64, 34, 38][index]}px ${FONT}`;
    context.fillText(line, -radius + 20, top + [262, 346, 548, 420][index], 990);
  });
}, 560);

/** The only figure that has ever moved on such a screen. */
const paintShare = (share: string) => paintTexture(256, (context) => {
  context.fillStyle = '#ffffff';
  context.font = `600 46px ${FONT}`;
  context.fillText(share, -120, 16);
}, 64);

export const blueScreen: Triumph = (theatre) => {
  theatre.lasts(3.1);
  theatre.lead((seconds) => {
    // Whatever moves stops with the rest.
    const time = Math.min(seconds, FREEZES);
    const jump = seconds > JUMPS && seconds < FAILS ? 0.16 : 0;
    return { lift: 0.9 * Math.sin(Math.min(1, time / 0.6) * Math.PI), turn: 0, x: jump * (Math.floor(seconds * 24) % 2 ? 1 : -1) };
  });
  const maps = [paintColumn(), paintColumn(), paintColumn()];
  maps.forEach((map, kind) => theatre.swarm(COLUMNS / 3, {
    map, additive: true, isWide: true, order: 1 + kind, z: 0.02,
  }, (index) => {
    const rank = index * 3 + kind;
    const [start, speed, size, side, torn] = [between(-0.5, 0.35), between(7, 15), between(0.75, 1.25), between(-0.3, 0.3), between(-2.4, 2.4)];
    return (seconds, { width, height }) => {
      if (seconds > FAILS + 0.06) return null;
      const [long, step] = [SIGNS * 0.42 * size, 0.42 * size];
      const distance = Math.floor(((Math.floor(Math.min(seconds, FREEZES) * FRAMES_A_SECOND) / FRAMES_A_SECOND - start) * speed) / step) * step;
      if (distance < 0) return null;
      return {
        x: ((rank + 0.5 + side) / COLUMNS - 0.5) * width + (seconds > JUMPS ? torn * (seconds > JUMPS + 0.1 ? 1 : 0.4) : 0), y: height / 2 + long / 2 - (distance % (height + long * 2)), width: 0.35 * size, height: long,
      };
    };
  }, (seconds) => clamp01(seconds / 0.12)));
  // Slices of the picture that no longer know where they go.
  theatre.swarm(9, {
    colors: [0x1dff62, 0x0b52c4, 0xeafff0], isWide: true, order: 4, z: 0.03,
  }, () => {
    const [top, tall, side, wide] = [between(-0.5, 0.5), between(0.06, 0.5), between(-0.4, 0.4), between(0.2, 0.9)];
    return (seconds, { width, height }) => (seconds > JUMPS + Math.abs(side) * 0.2 && seconds < FAILS ? {
      x: side * width, y: top * height, width: wide * width, height: tall,
    } : null);
  }, () => 0.45);
  theatre.sheet({
    color: BLUE, isWide: true, order: 5, z: 0.04,
  }, (seconds, { width, height }) => (seconds > FAILS ? { width: width * 1.06, height: height * 1.06 * (seconds > FAILS + 0.07 ? 1 : 0.3), opacity: 0.97 } : null));
  const [notice, ...shares] = [paintNotice(WORDS[theatre.isFrench ? 'fr' : 'en']), ...['0 %', '1 %'].map(paintShare)];
  Object.assign(notice, { minFilter: NearestFilter, generateMipmaps: true });
  const at = { shape: SHAPE, large: 12 };
  theatre.sheet({
    map: notice, isWide: true, order: 6, z: 0.05,
  }, (seconds, span) => {
    const { x, y, width } = roomFor(theatre, span, at);
    return seconds > FAILS + 0.12 ? {
      x, y, width, height: width / SHAPE,
    } : null;
  });
  shares.forEach((map, index) => theatre.sheet({
    map, isWide: true, order: 6, z: 0.05,
  }, (seconds, span) => {
    const { x, y, width } = roomFor(theatre, span, at);
    const isTurn = index ? seconds >= ADDS : seconds > FAILS + 0.3 && seconds < ADDS;
    return isTurn ? {
      x: x - width * 0.5 + (width * 128) / 1024 + (width * 12) / 1024, y: y - (width * 200) / 1024, width: width / 4, height: width / 16,
    } : null;
  }));
};
