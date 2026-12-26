import { Mesh, PlaneGeometry, Vector2 } from 'three';
import { cloudMapOnce } from '../cloudMap';
import { clamp01, easeOut, TAU } from '../criticalEffect';
import { paintTexture } from '../textures';
import { ivyOnce, IVY } from '../triumphs/ivy';
import { GOLD_LEAF, MINIATURE } from '../triumphs/miniature';
import { createPainting, FRAMED } from '../triumphs/shaders';
import { ease } from '../triumphs/sky';
import {
  pop, type Span, type Theatre, type Triumph,
} from '../triumphs/theatre';

/** The page was nearly finished. Then somebody knocks the ink over, and walks across it with wet paws, the die included. */
const [LANDS, SPILLS, WALKS, STRIDE] = [0.42, 0.72, 1.12, 0.105];
/** Where the ink fell, from the die, and the steps from there to the other side of the page: which one is on the die. */
const [BLOT_X, BLOT_Y] = [-2.75, 1.95];
const [STEPS, ON_DIE] = [12, 4];
/** The page, in die radii. */
const [PAGE_WIDTH, PAGE_HEIGHT] = [11.6, 9.4];

const SPOILED = /* glsl */`
varying vec2 vAt;
uniform sampler2D uIvy;
uniform sampler2D uChart;
uniform sampler2D uClouds;
uniform vec2 uPage;
uniform float uLaid;
uniform float uGrown;
uniform float uSpilled;
${MINIATURE}
${GOLD_LEAF}
/** How far from the ink, under zero in it. It runs further in some places than in others. */
float inkAt(vec2 at) {
  vec2 from = at - vec2(${BLOT_X.toFixed(2)}, ${BLOT_Y.toFixed(2)});
  float turned = atan(from.y, from.x), away = length(from);
  float lobes = .2 * sin(turned * 3. + 1.1) + .13 * sin(turned * 7. + 2.) + .07 * sin(turned * 13.);
  float off = away - uSpilled * (1.32 + lobes);
  // What was thrown further, and what runs down the page.
  for (int drop = 0; drop < 7; drop++) {
    float rank = float(drop), angle = rank * 2.4 + .5, flown = 1.7 + .9 * fract(rank * .618);
    vec2 place = vec2(cos(angle), sin(angle)) * flown * min(1., uSpilled * 1.3);
    off = min(off, length(from - place) - uSpilled * (.08 + .16 * fract(rank * .37 + .2)));
  }
  float down = clamp(-from.y, 0., 3.1 * uSpilled * uSpilled), bent = from.x + .35 + .06 * sin(from.y * 3.);
  off = min(off, length(vec2(bent, from.y + down)) - .13 * uSpilled);
  return off;
}
void main() {
  float soft = fwidth(vAt.x) * .9;
  vec4 worn = texture2D(uClouds, vAt * .11), fine = texture2D(uClouds, vAt * .37);
  // Calfskin: its sides are not quite straight, and darker.
  vec2 side = uPage * .5 - abs(vAt) + (worn.rg - .5) * .28;
  float rim = min(side.x, side.y), sheet = smoothstep(0., soft * 1.5, rim);
  vec3 color = mix(vec3(.93, .86, .7), vec3(.8, .68, .47), .75 * worn.r * worn.r + .5 * exp(-rim * 1.6)) * (.94 + .1 * fine.b);

  // The ivy is drawn on the whole page, and painted around the middle.
  vec2 at = abs(vAt) / ${IVY.toFixed(2)}, across = dFdx(vAt) * sign(vAt) / ${IVY.toFixed(2)}, down = dFdy(vAt) * sign(vAt) / ${IVY.toFixed(2)};
  vec4 painted = textureGrad(uIvy, at, across, down);
  vec3 chart = textureGrad(uChart, at, across, down).rgb;
  color = mix(color, vec3(.36, .22, .14), .62 * painted.a * smoothstep(.34, .1, dot(painted.rgb, vec3(.4, .4, .2))));
  vec3 toLight = normalize(vec3(-.5, .7, 1.));
  float inside = frameOf(vAt);
  vec2 rise;

  float ink = inkAt(vAt + (fine.rg - .5) * .16), wet = smoothstep(.0, -.34, ink);
  // Around the ink, the water that was in it washes the colours away.
  float washed = smoothstep(1.5, .0, ink - (worn.g - .5) * 1.6) * smoothstep(.2, 1., uSpilled);
  float there = painted.a * smoothstep(0., .02, uGrown - chart.r) * (1. - .72 * washed);
  color = mix(color, mix(painted.rgb, goldLeaf((fine.bg - .5) * .5, toLight, 0.), chart.g), there);
  vec4 tile = miniature(vAt, inside, soft, vec3(.33, .095, .24), vec3(.17, .4, .38), rise);
  vec3 mosaic = mix(tile.rgb * (.9 + .3 * worn.r), goldLeaf(rise + (fine.bg - .5) * .5, toLight, 0.), tile.a);
  float laid = smoothstep(soft, -soft, inside);
  color = mix(color, mix(mosaic, vec3(.62, .5, .42) + .25 * mosaic, .7 * washed), laid);
  color *= 1. - .5 * exp(-dot(vAt, vAt) * .5) * laid;
  // The mark of the water, darker where it stopped.
  float stopped = (ink - (worn.g - .5) * 1.6 - 1.45) * 5.;
  color *= 1. - vec3(.1, .13, .17) * exp(-stopped * stopped) * smoothstep(.4, 1., uSpilled);

  // The ink itself: thick, and it shines as long as it is wet.
  vec2 slope = vec2(dFdx(ink), dFdy(ink)) / soft * smoothstep(-.36, -.02, ink);
  float gleam = pow(max(0., dot(normalize(vec3(slope * .8, 1.)), normalize(vec3(-.42, .6, 1.1)))), 40.);
  vec3 black = mix(vec3(.1, .075, .12), vec3(.035, .025, .05), wet) + vec3(.75, .8, .95) * gleam * .55;
  color = mix(color, black, smoothstep(soft, -soft, ink) * step(.01, uSpilled));
  gl_FragColor = vec4(color * sheet * uLaid, sheet * uLaid);
}`;

const held = <Kind>(value: Kind) => ({ value });

/** As large as it is, unless the view is narrower. */
const sizeFor = ({ width, height }: Span) => Math.min(1, (width * 0.98) / PAGE_WIDTH, (height * 1.02) / PAGE_HEIGHT);

function addPage({ put, x, y }: Theatre) {
  const { paint: ivy, chart } = ivyOnce();
  const uniforms = {
    uIvy: held(ivy), uChart: held(chart), uClouds: held(cloudMapOnce()), uPage: held(new Vector2(PAGE_WIDTH, PAGE_HEIGHT)), uLaid: held(0), uGrown: held(0), uSpilled: held(0),
  };
  const plane = new PlaneGeometry(1, 1);
  const paint = createPainting(SPOILED, { ...uniforms, uSpan: held(new Vector2(PAGE_WIDTH + 0.6, PAGE_HEIGHT + 0.6)), uCentre: held(new Vector2()) }, { vertexShader: FRAMED, meets: 'veil' });
  const page = new Mesh(plane, paint);
  put(page, { order: 0, z: 0.008 }, [plane, paint, ivy, chart, uniforms.uClouds.value], (seconds, span) => {
    const laid = clamp01(seconds / 0.3);
    const size = sizeFor(span) * (1.12 - 0.12 * easeOut(laid));
    page.scale.set((PAGE_WIDTH + 0.6) * size, (PAGE_HEIGHT + 0.6) * size, 1);
    page.rotation.z = -0.02 - 0.05 * (1 - easeOut(laid));
    page.position.set(x, y, 0.008);
    uniforms.uLaid.value = laid;
    uniforms.uGrown.value = 0.72 * clamp01((seconds - 0.05) / 0.75);
    uniforms.uSpilled.value = seconds > SPILLS ? pop((seconds - SPILLS) / 0.5) * 0.94 + 0.06 * easeOut((seconds - SPILLS) / 2) : 0;
  });
}

/** A paw, wet with ink: a pad and four toes. */
const paintPaw = () => paintTexture(128, (pen, radius) => {
  pen.scale(radius / 26, radius / 26);
  pen.translate(-24, -24);
  Object.assign(pen, { fillStyle: '#ffffff' });
  pen.fill(new Path2D('M24 23C17 23 10 31 10 37.5C10 43 14.5 44.5 18.5 43C21.5 42 26.5 42 29.5 43C33.5 44.5 38 43 38 37.5C38 31 31 23 24 23ZM16.5 4A4.6 6.8 0 1 0 16.510 4ZM31.5 4A4.6 6.8 0 1 0 31.510 4ZM6.5 14A4.3 6.2 0 1 0 6.510 14ZM41.5 14A4.3 6.2 0 1 0 41.510 14Z'));
});

/** From the ink to the lower right corner of the page, over the die, one paw before the other. */
const stepAt = (index: number) => {
  const along = (index - ON_DIE) / (STEPS - 1 - ON_DIE);
  const [x, y] = along < 0 ? [BLOT_X * -along, BLOT_Y * -along] : [along * (PAGE_WIDTH / 2 - 0.9), -along * 3.4];
  const before = along < 0 ? Math.atan2(-BLOT_Y, -BLOT_X) : Math.atan2(-3.4, PAGE_WIDTH / 2 - 0.9);
  const aside = index % 2 ? 0.34 : -0.34;
  return { x: x - Math.sin(before) * aside, y: y + Math.cos(before) * aside, turn: before - TAU / 4 };
};
/** When each of them comes down. It stops for a moment on the die, to look at the player. */
const stepsDown = (index: number) => WALKS + index * STRIDE + (index > ON_DIE + 1 ? 0.34 : 0);

/** The steps on the page are under the die, and the two on the die are over it. */
function addPaws(theatre: Theatre) {
  const steps = Array.from({ length: STEPS }, (_, index) => index);
  const isOnDie = (index: number) => index === ON_DIE || index === ON_DIE + 1;
  // Less and less ink: the last ones can hardly be seen.
  const inks = steps.map((index) => {
    const dry = clamp01(index / (STEPS - 1)) ** 1.5;
    return [[0x12, 0xa8], [0x0d, 0x94], [0x16, 0x78]].reduce((tone, [from, to]) => tone * 256 + Math.round(from + (to - from) * dry * 0.55), 0);
  });
  ([[false, 1, 0.02], [true, 5, 1.72]] as const).forEach(([isHigh, order, z]) => {
    const own = steps.filter((index) => isOnDie(index) === isHigh);
    theatre.swarm(own.length, {
      map: paintPaw(), colors: own.map((index) => inks[index]), order, z,
    }, (rank) => {
      const index = own[rank];
      const { x, y, turn } = stepAt(index);
      const start = stepsDown(index);
      return (seconds, span) => {
        const age = seconds - start;
        if (age <= 0) return null;
        const size = isHigh ? 1 : sizeFor(span);
        // Beside the number, and not on it.
        const [left, top] = isHigh ? [index === ON_DIE ? -0.52 : 0.5, index === ON_DIE ? -0.3 : 0.42] : [x * size, y * size];
        return {
          x: left, y: top, turn, width: (isHigh ? 0.5 : 0.98 * size) * (0.7 + 0.3 * pop(age / 0.12)),
        };
      };
    });
  });
}

export const smudged: Triumph = (theatre) => {
  theatre.lasts(3.05);
  theatre.strike({ at: LANDS, shake: 0.06 }, { at: SPILLS, shake: 0.08 });
  const [steppedOn, left] = [stepsDown(ON_DIE), stepsDown(ON_DIE + 2)];
  theatre.lead((seconds) => {
    const flown = clamp01(seconds / LANDS);
    // It gives way a little under each paw.
    const under = [ON_DIE, ON_DIE + 1].reduce((sum, index) => sum + (seconds > stepsDown(index) ? Math.exp(-9 * (seconds - stepsDown(index))) : 0), 0);
    const leant = ease((seconds - steppedOn) / 0.08) * (1 - ease((seconds - left) / 0.2));
    return {
      lift: 0.8 * 4 * flown * (1 - flown), turn: 0.09 * leant - 0.05 * ease((seconds - left) / 0.25), squash: { x: 1 + 0.05 * under, y: 1 + 0.05 * under, z: 1 - 0.12 * under },
    };
  });
  let isWashed = false;
  theatre.sheet({ order: 0 }, (seconds) => {
    if (!isWashed && seconds >= steppedOn) {
      isWashed = true;
      theatre.renew();
    }
    return null;
  });
  addPage(theatre);
  addPaws(theatre);
};
