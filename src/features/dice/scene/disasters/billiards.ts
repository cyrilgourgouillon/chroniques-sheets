import {
  between, clamp01, easeOut, envelope, TAU,
} from '../criticalEffect';
import { jaggedLine, type Point } from '../ribbons';
import {
  addBalls, addTable, aimOf, apartIn, BALL, BLACK, DIE, playShot,
} from '../triumphs/billiards';
import { addPlane } from '../triumphs/plane';
import { ease } from '../triumphs/sky';
import { stageIn, type Span, type Triumph } from '../triumphs/theatre';
import { addPuff } from './mishaps';

/** It steps back, runs, and slips: the rack hardly opens. A long silence. Then the black one leaves, all by itself, and goes in: that is how a game is lost. */
const [RUNS, SLIPS, STOPS, LEAVES] = [0.32, 0.5, 0.95, 1.3];
/** When it goes in. */
const POTS = 2.12;
/** How hard the first ball is hit. A 20 does it eight times as well. */
const TIMID = 14;
/** Where it ends up after its slip: out of the way, so that everybody sees the black one leave. */
const [HOME, ASIDE] = [-0.1, 1.3];

/** What the rules say of it, in chalk on the cloth: two strokes, one after the other. */
const CROSS = /* glsl */`
float strokeAt(vec2 at, vec2 from, vec2 to, float drawn) { vec2 way = (to - from) * max(drawn, .001); float along = clamp(dot(at - from, way) / dot(way, way), 0., 1.); return length(at - from - way * along); }
void main() {
  vec2 at = vAt / uSmall;
  float first = strokeAt(at, vec2(-2.6, 2.5), vec2(2.5, -2.7), clamp(uDrawn * 2., 0., 1.)), second = uDrawn > .5 ? strokeAt(at, vec2(2.7, 2.6), vec2(-2.6, -2.5), clamp(uDrawn * 2. - 1., 0., 1.)) : 9.;
  float off = min(first, second) + (texture2D(uClouds, at * .8).b - .5) * .1;
  // Chalk only holds on the top of the threads.
  float held = smoothstep(.2, .11, off) * smoothstep(.22, .52, texture2D(uClouds, at * 2.6).b + .1) * .86;
  gl_FragColor = vec4(vec3(.93, .95, .9) * held, held) * uLamp;
}`;

/** Forwards and aside of the shot, from the die. */
const along = ([aimX, aimY]: [number, number], forth: number, aside: number): Point => [aimX * forth - aimY * aside, aimY * forth + aimX * aside];

/** The shot of a 1: the rack hardly opens, and only the black one goes in. */
export function playBadly(span: Span, x: number, y: number) {
  const aim = aimOf(span, x, y);
  return playShot(span, x, y, aim, {
    at: SLIPS,
    force: TIMID,
    die: along(aim, HOME, ASIDE),
    drag: 2.6,
    alone: {
      index: BLACK,
      from: LEAVES,
      to: POTS,
      // The one in the middle, on the side of the die: nothing is in front of it, and the result is written on the other side.
      pocket: (pockets) => {
        const [asideX, asideY] = along(aim, 0, 1);
        return pockets.filter(([toX, toY]) => (toX - x) * asideX + (toY - y) * asideY > 1).reduce((best, place) => (Math.hypot(place[0] - x, place[1] - y) < Math.hypot(best[0] - x, best[1] - y) ? place : best));
      },
    },
  });
}

export const miscue: Triumph = (theatre) => {
  const { x, y } = theatre;
  theatre.lasts(3.1);
  const courseAt = (seconds: number, span: Span): Point => {
    const back = -0.95 * easeOut(seconds / RUNS);
    const run = clamp01((seconds - RUNS) / (SLIPS - RUNS)) ** 2;
    const reach = apartIn(span) - BALL - DIE;
    const slid = easeOut((seconds - SLIPS) / (STOPS - SLIPS));
    return [back + (0.95 + reach) * run + (HOME - reach) * slid, ASIDE * slid];
  };
  theatre.lead((seconds, span) => {
    const [forth, aside] = courseAt(seconds, span);
    const [left, up] = along(aimOf(span, x, y), forth, aside);
    const slipping = clamp01((seconds - SLIPS) / (STOPS - SLIPS));
    const sigh = 0.3 * envelope(seconds, [LEAVES + 0.55, LEAVES + 0.75, LEAVES + 0.75, LEAVES + 0.95]);
    return {
      lift: 0.55 * Math.sin(slipping * Math.PI) + sigh, turn: 2 * TAU * easeOut(slipping), x: left, y: up,
    };
  });
  theatre.strike({ at: SLIPS, shake: 0.06 }, { at: POTS, shake: 0.14 });
  // The evening is over: the lamp goes down, slowly.
  const lampAt = (seconds: number) => 1 - 0.5 * ease((seconds - POTS - 0.1) / 0.9);
  addTable(theatre, (seconds) => ({ lamp: lampAt(seconds), shown: ease(seconds / 0.28) }));
  addPlane(theatre, CROSS, { uDrawn: 0, uSmall: 1, uLamp: 1 }, { size: 8, order: 1, z: 0.02 }, (seconds, span) => (seconds > POTS + 0.12 ? { uDrawn: clamp01((seconds - POTS - 0.12) / 0.42), uSmall: stageIn(span), uLamp: lampAt(seconds) } : null));

  // The mark that it leaves on the cloth: somebody will have to pay for it.
  const scrape = (from: number, wide: number, opacity: number) => {
    const line = jaggedLine([0, 0], [1, 0], 22, 0.018);
    theatre.thread(line, {
      width: wide, color: 0xbfe0d0, order: 1, z: 0.012,
    }, (seconds, span) => {
      const [startX, startY] = along(aimOf(span, x, y), courseAt(SLIPS, span)[0] + from, from * 0.6);
      const [endX, endY] = along(aimOf(span, x, y), courseAt(STOPS, span)[0] - 0.2 + from, ASIDE - 0.2 + from * 0.6);
      return {
        drawn: easeOut((seconds - SLIPS) / (STOPS - SLIPS)), x: startX, y: startY, turn: Math.atan2(endY - startY, endX - startX), size: Math.hypot(endX - startX, endY - startY), opacity,
      };
    });
  };
  scrape(0, 0.045, 0.5);
  scrape(0.22, 0.02, 0.4);
  addPuff(theatre, 14, {
    at: SLIPS, colors: [0x8fc4ff, 0x5a9be8, 0xb8dcff], reach: [0.2, 1.7], size: [1, 2], strength: 0.4, lasts: 0.9,
  });

  addBalls(theatre, (span) => playBadly(span, x, y));
};
