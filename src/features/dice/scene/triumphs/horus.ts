import { between, TAU } from '../criticalEffect';
import { SIGNS } from '../hieroglyphs';
import { once, paintTexture } from '../textures';
import { addGrains, type Speck } from './grains';
import { addPlane } from './plane';
import { stageIn, type Part, type Theatre } from './theatre';

/** What both scenes of the eye of Horus have in common: an eye of gold whose pupil is the die, a circle of hieroglyphs, and the light that comes out of the one and wakes the others. */
export const [LANDS, OPENS] = [0.46, 0.54];
/** Half of the opening of the eye, in die radii, and how far its picture goes. */
const [EYE_WIDE, EYE_HIGH, FRAME] = [3.3, 1.95, 5.3];
/** How far the circle goes. */
const CIRCLE = 6.2;

const COUNT = 26;
const paintSigns = () => paintTexture(1024, (pen, radius) => {
  Object.assign(pen, {
    strokeStyle: '#ffd98a', shadowColor: '#ffab3c', shadowBlur: radius * 0.02, lineCap: 'round', lineJoin: 'round',
  });
  for (const [reach, width] of [[0.975, 0.008], [0.945, 0.003], [0.785, 0.003], [0.755, 0.007]]) {
    Object.assign(pen, { lineWidth: radius * width });
    pen.beginPath();
    pen.arc(0, 0, radius * reach, 0, TAU);
    pen.stroke();
  }
  for (let sign = 0; sign < COUNT; sign += 1) {
    pen.save();
    pen.rotate((sign / COUNT) * TAU);
    pen.translate(0, -radius * 0.866);
    pen.scale(radius * 0.0049, radius * 0.0049);
    pen.translate(-10, -12);
    Object.assign(pen, { lineWidth: 1.9 });
    pen.stroke(new Path2D(SIGNS[(sign * 3) % SIGNS.length]));
    pen.restore();
  }
});
const signsOnce = once(paintSigns);

/** A jewel, as they were worn: gold, with turquoise and lapis between its partitions. The opening is left empty. */
const paintEye = () => paintTexture(1024, (pen, radius) => {
  // In die radii, with up at the top.
  pen.scale(radius / FRAME, -radius / FRAME);
  const almond = (grow: number) => {
    const [aside, high] = [EYE_WIDE + grow * 1.5, (EYE_HIGH + grow) * 2];
    return new Path2D(`M${-aside} 0Q0 ${high} ${aside} 0Q0 ${-high} ${-aside} 0Z`);
  };
  const gold = pen.createLinearGradient(0, 3.4, 0, -3.8);
  ([[0, '#f6d27a'], [0.3, '#e0a93c'], [0.55, '#c98a24'], [1, '#8f5512']] as const).forEach(([at, tone]) => gold.addColorStop(at, tone));
  const [turquoise, lapis] = [['#0a4e58', '#1b98a0'], ['#0a1a50', '#2450b8']];
  const inlaid = (shape: Path2D, [deep, bright]: string[], size: number) => {
    Object.assign(pen, { lineJoin: 'round', lineCap: 'round' });
    ([['#2a1606', 0.62], ['#ffe6a0', 0.52], [gold, 0.47], ['#2a1606', 0.29], [deep, 0.25], [bright, 0.17]] as const).forEach(([strokeStyle, lineWidth]) => {
      Object.assign(pen, { strokeStyle, lineWidth: lineWidth * size });
      pen.stroke(shape);
    });
    // The partitions, then a gloss.
    Object.assign(pen, { strokeStyle: gold, lineWidth: 0.27 * size, lineCap: 'butt' });
    pen.setLineDash([0.05, 0.68]);
    pen.stroke(shape);
    pen.setLineDash([]);
    Object.assign(pen, { strokeStyle: 'rgb(255 255 255 / 0.28)', lineWidth: 0.04 * size });
    pen.stroke(shape);
  };
  inlaid(new Path2D('M-3.35 1.62C-2 3.2 1.3 3.45 3.75 1.95'), lapis, 1);
  inlaid(new Path2D('M-0.95 -1.95C-1 -2.7 -1.1 -3.1 -1.45 -3.55'), turquoise, 0.92);
  inlaid(new Path2D('M0.55 -1.98C0.95 -3.15 2.2 -3.62 2.92 -2.98C3.42 -2.45 2.98 -1.86 2.5 -2.06C2.18 -2.24 2.28 -2.6 2.55 -2.62'), turquoise, 0.92);
  inlaid(new Path2D('M3.5 0C3.8 -0.12 4.1 -0.14 4.45 0'), lapis, 0.86);
  inlaid(almond(0.2), turquoise, 1.05);
  Object.assign(pen, { globalCompositeOperation: 'destination-out', fillStyle: '#000' });
  pen.fill(almond(0));
  Object.assign(pen, { globalCompositeOperation: 'source-over' });
});
const eyeOnce = once(paintEye);

/** What the two scenes tell the light, at each moment. */
export interface Gaze {
  /** How open the eye is, how bright what comes out of it, and how far that goes. */
  opened: number;
  glow: number;
  reach: number;
  /** How many of the signs are awake, from the top, and what the whole circle gets when the eye opens. */
  awake: number;
  wave: number;
  shown: number;
  /** How far the curse has gone over the gold. */
  veins?: number;
}
const NUMBERS = {
  uOpen: 0, uGlow: 0, uReach: 1, uAwake: 0, uWave: 0, uShown: 0, uVeins: 0, uCursed: 0, uFrom: 0, uSmall: 1,
};
/** Where it looks: two wide beams, on both sides, that turn without a jolt. */
const LOOK = /* glsl */`
float lookAt(float turn) { return pow(abs(cos(turn - .5 - uTime * .95)), 34.); }
/** About once a second, a round of light goes from the eye to the signs. */
float beatAt(float away) {
  float share = fract((uTime - uFrom) / .92), front = away - 1.9 - 4.9 * pow(share, .75);
  return step(uFrom, uTime) * exp(-front * front * 5.) * (1. - share * .35);
}
vec3 toneOf(vec3 alive, vec3 cursed) { return mix(alive, cursed, uCursed); }`;

const SIGNS_LIT = /* glsl */`
${LOOK}
uniform sampler2D uSigns;
void main() {
  vec2 at = vAt / uSmall;
  float slow = -uTime * .1, turn = atan(at.y, at.x), top = abs(atan(at.x, at.y)) / 3.1416;
  vec2 place = mat2(cos(slow), -sin(slow), sin(slow), cos(slow)) * at / ${(CIRCLE * 2).toFixed(1)} + .5;
  float sign_ = pow(texture2D(uSigns, place).a, .8) * step(max(abs(place.x - .5), abs(place.y - .5)), .5);
  // Most of this square is empty.
  if (sign_ < .004) discard;
  // One after the other, down both sides. Then each time that the eye looks their way.
  float awake = smoothstep(0., .12, uAwake * 1.12 - top), edge = exp(-pow((uAwake * 1.12 - top - .06) * 11., 2.)) * step(uAwake, .999);
  float look = lookAt(turn) * uGlow * (1. - uCursed), beat = beatAt(length(at)) * uGlow;
  vec3 tone = toneOf(vec3(1., .74, .3), vec3(1., .2, .09));
  vec3 light = mix(tone, vec3(1., .95, .8), clamp(look * .9 + edge * .6 + uWave * .3 + beat * .45, 0., 1.) * (1. - uCursed * .6)) * sign_ * awake * (.55 + .65 * look + .45 * edge + .4 * uWave + .5 * beat);
  gl_FragColor = vec4(light, sign_ * awake * .35) * uShown;
}`;

const LIGHT = /* glsl */`
${LOOK}
void main() {
  vec2 at = vAt / uSmall, way = normalize(at + 1e-4);
  float away = length(at), turn = atan(at.y, at.x), open_ = max(uOpen, .02);
  float inside = smoothstep(.03, -.08, abs(at.y) / open_ - ${EYE_HIGH.toFixed(2)} * (1. - pow(at.x / ${EYE_WIDE.toFixed(2)}, 2.))) * step(abs(at.x), ${EYE_WIDE.toFixed(2)});
  // Shafts of light, wide ones and thin ones, that slide over each other. A curse draws them in.
  float drawn = mix(.03, -.16, uCursed) * uTime;
  float wide = texture2D(uClouds, way * .34 + uTime * .016).r, thin = texture2D(uClouds, way * .95 - uTime * .021 + 3.1).r, dust = texture2D(uClouds, at * .1 + way * drawn).g;
  float shafts = smoothstep(.38, .72, wide) * .95 + smoothstep(.45, .7, thin) * .75;
  float far = clamp(1. - (away - 1.2) / (5.1 * uReach), 0., 1.), further = clamp(1. - (away - 1.2) / (5.6 * uReach), 0., 1.);
  float look = lookAt(turn) * (1. - uCursed);
  float light = (shafts * (.55 + .7 * dust) * far + look * sqrt(further) * (.6 + .5 * dust) + beatAt(away) * (.18 + .5 * shafts) * sqrt(further) * .7) * uGlow;
  vec3 tone = toneOf(mix(vec3(1., .6, .17), vec3(1., .82, .46), far * far), mix(vec3(.62, .03, .02), vec3(1., .3, .1), far * far));
  vec3 color = tone * light * (1. - inside);
  // The iris: gold against the die, turquoise further, with its fibres and a dark edge.
  float fibre = texture2D(uClouds, way * .9 + away * .03).b * .6 + texture2D(uClouds, way * 1.7 + 1.7 - away * .02).b * .6;
  vec3 iris = mix(toneOf(vec3(1., .86, .42), vec3(1., .36, .1)), toneOf(vec3(.05, .5, .54), vec3(.42, .015, .02)), smoothstep(1., 1.62, away)) * (.34 + mix(.8, .95, uCursed) * fibre);
  iris *= smoothstep(2.02, 1.8, away);
  vec3 white = toneOf(vec3(.42, .6, .56), vec3(.16, .03, .03)) * (.35 + .65 * exp(-max(away - 1.9, 0.) * 1.3));
  vec3 within = mix(white, iris, smoothstep(2.04, 1.94, away)) + tone * exp(-max(away - .9, 0.) * 2.6) * mix(.34, .7, uCursed) * uGlow;
  // The lids leave a shadow.
  within *= .55 + .45 * smoothstep(0., .55, ${EYE_HIGH.toFixed(2)} * (1. - pow(at.x / ${EYE_WIDE.toFixed(2)}, 2.)) - abs(at.y) / open_);
  color += within * inside * (.35 + mix(.6, .75, uCursed) * uGlow);
  gl_FragColor = vec4(color, max(inside * .92, .22 * light)) * uShown;
}`;

const JEWEL = /* glsl */`
${LOOK}
uniform sampler2D uPainted;
void main() {
  vec2 at = vAt / uSmall, place = vec2(at.x, at.y / max(uOpen, .02)) / ${(FRAME * 2).toFixed(1)} + .5;
  vec4 paint = texture2D(uPainted, place);
  if (paint.a < .004) discard;
  // As it was painted: the card reads it for its own lights.
  vec3 color = pow(max(paint.rgb, 0.), vec3(1. / 2.2));
  float gold = smoothstep(.1, .32, color.r - color.b), there = paint.a * step(max(abs(place.x - .5), abs(place.y - .5)), .5);
  // Lit from inside, with a gleam that slides over the metal now and then.
  float slides = at.x * .82 + at.y * .57 + 7. - mod(uTime * 6.2, 14.5), gleam = exp(-slides * slides * 1.5);
  vec3 alive = color * (.66 + .3 * uGlow + .22 * uGlow * exp(-max(length(at) - 1.8, 0.) * .8)) + (vec3(1., .8, .42) * gold + .1) * gleam * .55 * uGlow;
  // What it looks at catches the light as well.
  alive += color * vec3(1., .85, .6) * lookAt(atan(at.y, at.x)) * .45 * uGlow;
  // Or tarnished, with something red that goes along its veins.
  float ridge = abs(texture2D(uClouds, at * .085 + .21).r - .5), small = abs(texture2D(uClouds, at * .19 + .63).r - .5), front = smoothstep(0., .8, uVeins * 6.4 - length(at));
  float vein = max(smoothstep(.022, .004, ridge), .7 * smoothstep(.024, .006, small)) * front;
  vec3 dull = vec3(dot(color, vec3(.4, .45, .15))) * vec3(.66, .5, .44) * (.5 + .35 * uGlow) + vec3(.5, .05, .02) * exp(-max(length(at) - 1.6, 0.) * 1.1) * uGlow;
  dull = mix(dull, color * .55, .3);
  dull = mix(dull, vec3(1., .2, .06) * (.25 + .85 * uGlow), vein);
  gl_FragColor = vec4(mix(alive, dull, uCursed) * there, there) * uShown;
}`;

/** The three of them, from the ground up: the light, the circle and the jewel. */
export function addEye(theatre: Theatre, { isCursed = false, from }: { isCursed?: boolean; from: number }, act: (seconds: number) => Gaze) {
  const [signs, painted] = [signsOnce(), eyeOnce()];
  ([[LIGHT, 13.2, 0.006, {}, []], [SIGNS_LIT, 13.2, 0.012, { uSigns: { value: signs } }, [signs]], [JEWEL, 11.4, 0.03, { uPainted: { value: painted } }, [painted]]] as const).forEach(([shader, size, z, uniforms, held], order) => {
    addPlane(theatre, shader, NUMBERS, {
      size, order, z, uniforms, held,
    }, (seconds, span) => {
      const {
        opened, glow, reach, awake, wave, shown, veins = 0,
      } = act(seconds);
      return shown > 0 ? {
        uOpen: opened, uGlow: glow, uReach: reach, uAwake: awake, uWave: wave, uShown: shown, uVeins: veins, uCursed: isCursed ? 1 : 0, uFrom: from, uSmall: stageIn(span),
      } : null;
    });
  });
}

/** Sand of gold. The eye throws it out as it opens, then it goes round, and it only shines where the eye is looking. `own`: how far it goes, from which side, its chance, and how fast. */
const whirling = (leaves: number, gone: number) => /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float thrown = 1. - exp(-3.6 * age), closing = smoothstep(${leaves.toFixed(2)}, ${gone.toFixed(2)}, uTime + own.z * .2);
  float reach = mix(.9, own.x + .16 * sin(uTime * 1.9 + own.z * 40.), thrown) * (1. - closing * closing);
  float turn = own.y + own.w * (uTime * (.35 + 2.1 / own.x) + 1.1 * thrown + 1.6 * closing);
  vec2 way = vec2(cos(turn), sin(turn)), aside = vec2(-way.y, way.x) * own.w;
  at.xy = way * reach;
  trail = aside * (.05 + .14 * thrown) + way * (.9 * exp(-5. * age) - .5 * closing);
  float look = pow(abs(cos(turn - .5 - uTime * .95)), 12.);
  size *= (.75 + .85 * look) * smoothstep(0., .06, age) * (1. - .8 * closing);
  light = vec4(vec3(.42 + 1.5 * look) + vec3(1.1, .8, .4) * exp(-5. * age), .22);
}`;
export function addGoldenSand(theatre: Theatre, from: number, leaves: number, gone: number, count = 760) {
  addGrains(theatre, Array.from({ length: count }, (_, index): Speck => ({
    from: [0, 0, 0.5], start: from + between(0, 0.12), own: [2.3 + 3.9 * Math.random() ** 0.8, between(0, TAU), Math.random(), index % 7 ? 1 : -1], tone: [0xffd36b, 0xe9a83a, 0xffefc0, 0xffc04a, 0x7fe6dc][index % 5], size: between(0.05, 0.14),
  })), { flight: whirling(leaves, gone), until: gone, order: 3 });
}

/** The other way round: embers, that the eye breathes in, faster and faster. */
const breathedIn = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float share = clamp(age / own.w, 0., 1.), pulled = share * share * (.35 + .65 * share);
  float reach = mix(own.x, .75, pulled), turn = own.y + pulled * 2.4;
  vec2 way = vec2(cos(turn), sin(turn)), aside = vec2(-way.y, way.x);
  at.xy = way * reach;
  trail = -way * (.12 + 1.3 * share * share) + aside * .6 * share;
  trail *= .62;
  size *= smoothstep(0., .18, share) * step(age, own.w) * (1. - .5 * share);
  float burns = smoothstep(3.6, 1.3, reach);
  light = vec4(mix(vec3(1.), vec3(1.5, 1.35, 1.1), burns), .8 - .65 * burns);
}`;
export function addEmbers(theatre: Theatre, from: number, until: number, count = 780) {
  addGrains(theatre, Array.from({ length: count }, (_, index): Speck => {
    const lasts = between(0.6, 1.15);
    // More and more of it.
    return {
      from: [0, 0, 0.5], start: from + (until - from - lasts) * Math.random() ** 0.75, own: [between(4.4, 6.4), between(0, TAU), 0, lasts], tone: [0xd8391a, 0xff7a2e, 0x8e1d14, 0xffb45c, 0xc22a16][index % 5], size: between(0.08, 0.22),
    };
  }), { flight: breathedIn, until, order: 3 });
}

/** A few jets that curl as they leave, as if something had been let out. `own`: which way its jet goes, how far aside it is, how fast, and how long it lasts. */
const LET_OUT = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float left = 1. - age / own.w, reach = .9 + own.z * age * (1. - .22 * age);
  float turn = own.x + 1.15 * age + .5 * sin(uTime * 2.6 + own.x * 3.) * age + own.y * (.12 + .3 * age);
  vec2 way = vec2(cos(turn), sin(turn)), aside = vec2(-way.y, way.x);
  at.xy = way * reach;
  trail = (way * own.z + aside * reach * 1.15) * .075 * left;
  size *= smoothstep(0., .06, age) * max(0., left) * (1. + 1.2 * age);
  light = vec4(mix(vec3(.75, .12, .1), vec3(1.7, 1.25, .9), max(0., left) * max(0., left)), .15);
}`;
const JETS = 6;
export function addJets(theatre: Theatre, from: number, until: number, count = 560) {
  addGrains(theatre, Array.from({ length: count }, (_, index): Speck => {
    const lasts = between(0.55, 1);
    return {
      from: [0, 0, 0.7], start: from + (until - from - 0.5) * Math.random(), own: [((index % JETS) / JETS) * TAU + 0.4, between(-1, 1), between(3.8, 6.4), lasts], tone: [0xff8a3c, 0xff4a22, 0xffc070, 0xd8261a][index % 4], size: between(0.07, 0.19),
    };
  }), { flight: LET_OUT, until: until + 0.55, order: 4 });
}

/** Embers for tears: they well up along the lower lid, run down the two lines of the mark, and fall. */
const WEPT = /* glsl */`
void fly(float age, vec4 own, inout vec3 at, inout float size, inout vec2 trail, inout vec4 light) {
  float left = 1. - age / own.w, falls = .9 * age + 4.2 * age * age;
  at.xy += vec2(own.x * age + .06 * sin(own.z + uTime * 9.), -falls);
  trail = vec2(own.x, -.9 - 8.4 * age) * .055;
  size *= smoothstep(0., .1, age) * max(0., left);
  light = vec4(mix(vec3(.8, .16, .1), vec3(1.9, 1.5, 1.05), left), .1);
}`;
export function addTears(theatre: Theatre, from: number, until: number, count = 340) {
  addGrains(theatre, Array.from({ length: count }, (_, index): Speck => {
    // Most of them where the mark is, and a few all along the lid.
    const place = index % 4 ? [-0.95, 0.75][index % 2] + between(-0.22, 0.22) : between(-2.3, 2.3);
    return {
      from: [place, -EYE_HIGH * (1 - (place / EYE_WIDE) ** 2) - 0.12, 0.8], start: between(from, until - 0.1), own: [between(-0.25, 0.25), 0, between(0, TAU), between(0.45, 0.8)], tone: [0xffa552, 0xff6a2c, 0xffd08a][index % 3], size: between(0.06, 0.15),
    };
  }), { flight: WEPT, until: until + 0.75, order: 4 });
}

/** One sign, alone, in its own light. */
const paintSign = (sign: number, tone: string) => paintTexture(96, (pen, radius) => {
  pen.scale(radius / 17, radius / 17);
  pen.translate(-10, -12);
  const shape = new Path2D(SIGNS[sign]);
  Object.assign(pen, { lineCap: 'round', lineJoin: 'round' });
  ([[`rgb(${tone} / 0.16)`, 7], [`rgb(${tone} / 0.3)`, 4.4], [`rgb(${tone})`, 2.3], ['rgb(255 246 224 / 0.85)', 0.9]] as const).forEach(([strokeStyle, lineWidth]) => {
    Object.assign(pen, { strokeStyle, lineWidth });
    pen.stroke(shape);
  });
});
/** Some of the signs come off. `partOf` says where each of them goes. */
export function addLooseSigns({ swarm }: Theatre, tone: string, each: number, partOf: (index: number) => Part) {
  [0, 2, 3, 6, 7].forEach((sign, kind) => swarm(each, {
    map: paintSign(sign, tone), additive: true, order: 5, z: 0.7,
  }, (index) => partOf(index * 5 + kind)));
}
export const LOOSE_KINDS = 5;
