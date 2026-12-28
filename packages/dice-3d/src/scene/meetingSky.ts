import {
  DataTexture, DataUtils, HalfFloatType, LinearFilter, RedFormat, RepeatWrapping, Vector2,
} from 'three';
import { cloudMapOnce } from './cloudMap';
import { TAU } from './criticalEffect';
import { paintBeam } from './ribbons';
import { outlineOf, type Reach } from './silhouette';
import {
  addBackdrop, addGlare, CROWN, DAYLIGHT, FARTHEST, NIGHTFALL, SHOCK, SKY_WIDE, type Shock,
} from './triumphs/crown';
import type { Theatre } from './triumphs/theatre';

/** The sky of two dice that meet, at a time after they have landed. They play the sun and the moon themselves: only what surrounds them is here. */
export interface Meeting {
  /** Where the sun is, from the middle of the meeting. */
  sun: readonly [x: number, y: number];
  day: number;
  crown: number;
  /** How dark the page is, before the night. */
  shade: number;
  shadow: readonly [begins: number, ends: number];
  shock: Shock;
}

/** This one goes further than that of any natural 20: nothing is rarer. */
const WIDER = 1.85;

const SKY = /* glsl */`
${SKY_WIDE}
${CROWN}
${DAYLIGHT}
${NIGHTFALL}
${SHOCK}
uniform sampler2D uOutline;
uniform float uSize;
uniform vec2 uSun;
uniform float uDay;
uniform float uCrown;
void main() {
  float reach = length(vAt);
  vec2 side = vAt / max(reach, .0001);
  float turned = turnOf(side);
  vec3 light = vec3(0.);
  // Everything leaves from the sides of the die that hides the sun, and forgets them further away.
  float off = reach - texture2D(uOutline, vec2(turned, .5)).r;
  if (uShock.y > 0.) light += shockAt(turned, off);
  if (uCrown > 0.) {
    float far = max(0., off) / (uSize * ${WIDER.toFixed(2)});
    if (far < ${FARTHEST.toFixed(1)}) light += crownAt(side, turned, far, uCrown);
  }
  if (uDay > 0.) {
    vec2 fromSun = vAt - uSun;
    light += uDay * dayAt(turnOf(fromSun), max(0., length(fromSun) / uSize - 1.));
  }
  gl_FragColor = nightWith(light);
}`;

const SAMPLES = 256;
/** How far something goes in each direction, for the graphics card to read. */
function drawn(outline: Reach) {
  const reaches = Uint16Array.from({ length: SAMPLES }, (_, index) => DataUtils.toHalfFloat(outline(((index + 0.5) / SAMPLES) * TAU)));
  const map = new DataTexture(reaches, SAMPLES, 1, RedFormat, HalfFloatType);
  return Object.assign(map, {
    wrapS: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearFilter, needsUpdate: true,
  });
}

/** `outline` is that of what hides the sun, `size` the radius of what is hidden, and `side` where the moon comes from. */
export function addMeeting(theatre: Theatre, {
  outline, size, side, at, sparks,
}: {
  outline: Reach;
  size: number;
  side: 1 | -1;
  at: (seconds: number) => Meeting;
  /** The moments when a single point of the sun is left, on the side of the moon or on the other. */
  sparks: readonly { isBehind: boolean; glare: (seconds: number) => number }[];
}) {
  const held = <Kind>(value: Kind) => ({ value });
  const uniforms = {
    uClouds: held(cloudMapOnce()), uOutline: held(drawn(outline)), uCourse: held(new Vector2(side, 0)), uClock: held(0), uSize: held(size), uSun: held(new Vector2()), uDay: held(0), uCrown: held(0), uShade: held(0), uShadow: held(new Vector2(99, 99)), uShock: held(new Vector2()),
  };
  addBackdrop(theatre, SKY, uniforms, [uniforms.uClouds.value, uniforms.uOutline.value], (seconds) => {
    const {
      sun, day, crown, shade, shadow, shock,
    } = at(seconds);
    uniforms.uClock.value = seconds;
    uniforms.uSun.value.set(...sun);
    uniforms.uDay.value = day;
    uniforms.uCrown.value = crown;
    uniforms.uShade.value = shade;
    uniforms.uShadow.value.set(...shadow);
    uniforms.uShock.value.set(...shock);
    return shade > 0;
  });

  // Its sides shine, white.
  const edge = outlineOf(outline);
  const glow = paintBeam('rgb(255 255 255)', 'rgb(226 234 255');
  ([[0.36, glow, 0.8], [0.1, undefined, 1]] as const).forEach(([width, soft, share]) => theatre.thread(edge, {
    width, map: soft, color: 0xffffff, additive: true, order: 4, z: 0.018,
  }, (seconds) => ({ drawn: 1, opacity: share * at(seconds).crown })));

  sparks.forEach(({ isBehind, glare }) => {
    const way = isBehind ? -side : side;
    const away = outline(way > 0 ? 0 : Math.PI);
    addGlare(theatre, { glare, tilt: () => 0.4, placeAt: () => [way * away, 0] });
  });
}
