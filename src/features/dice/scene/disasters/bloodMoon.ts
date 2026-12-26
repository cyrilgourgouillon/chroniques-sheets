import {
  Mesh, PlaneGeometry, Vector2, Vector3, type MeshPhysicalMaterial,
} from 'three';
import { burning, BURNT, WHOLE } from '../burning';
import { cloudMapOnce } from '../cloudMap';
import { clamp01, envelope } from '../criticalEffect';
import { moonMapOnce } from '../moonMap';
import { skinOf } from '../triumphs/pieces';
import { paintSpot } from '../triumphs/props';
import { createPainting, FRAMED } from '../triumphs/shaders';
import { NEBULA } from '../triumphs/crown';
import {
  addAsh, addBats, addStars, ease,
} from '../triumphs/sky';
import type { Span, Theatre, Triumph } from '../triumphs/theatre';

/** The sun goes out, and there was a moon behind it. Then the shadow of the Earth is on it, and it starts to beat. */
const [DIES, DEAD, FULL, REDDENS, SETS, OVER] = [0.16, 0.78, 0.95, 1.6, 2.9, 3.4];
const BEATS = [1.66, 2.1, 2.52];
const MOON = 4.1;

const NIGHT = /* glsl */`
#define TAU 6.2831853
varying vec2 vAt;
uniform sampler2D uClouds;
uniform sampler2D uGround;
uniform float uClock;
uniform float uMoon;
uniform float uLit;
uniform float uShade;
uniform vec3 uFrom;
uniform vec2 uEarth;
uniform float uRed;
uniform float uBlood;
uniform float uBeat;
uniform float uCover;
uniform float uKept;

${NEBULA}
void main() {
  float reach = length(vAt);
  vec2 at = vAt / uMoon;
  float away = reach / uMoon;
  float soft = 1.2 * fwidth(away);
  float disc = smoothstep(1. + soft, 1. - soft, away);
  float far = max(0., away - 1.);
  float turned = atan(at.y, at.x) / TAU;
  vec3 light = vec3(0.);

  if (disc > 0.) {
    vec4 ground = texture2D(uGround, at * .497 + .5);
    float up = sqrt(max(0., 1. - away * away));
    vec3 faces = normalize(vec3(at + (ground.rg - .5) * 1.9, up + .02));
    float day = max(0., dot(faces, uFrom));
    float pale = ground.b * (.72 + .56 * ground.b);
    vec3 white = vec3(1.02, .98, .9) * pale * pow(day, .8) * 1.12;
    // The shadow of the Earth is round, blue at its edge, where the light goes through the highest air, and red inside.
    float inside = 1.62 - length(at - uEarth);
    float shadow = smoothstep(-.16, .1, inside);
    vec3 red = mix(vec3(1., .36, .13), vec3(.62, .035, .03), smoothstep(.0, 1.05, inside)) * pale * (.34 + .8 * day);
    light = mix(white * (1. - .55 * smoothstep(-.6, -.05, inside)), red, shadow);
    float rimmed = (inside + .06) * 9.;
    light += vec3(.16, .5, .62) * pale * day * exp(-rimmed * rimmed) * .8;
    // The blood leaves from the die, and goes further with each beat.
    float bent = turned + .045 * (texture2D(uClouds, at * .42 + .3).g - .5) * (.4 + away);
    float large = 1. - abs(2. * texture2D(uClouds, vec2(bent * 3., away * .13 + .2)).r - 1.);
    float small = 1. - abs(2. * texture2D(uClouds, vec2(bent * 7. + .4, away * .24 + .6)).g - 1.);
    float veins = pow(large, 22.) + .75 * pow(small, 26.) * smoothstep(.22, .6, away);
    float come = smoothstep(uBlood, uBlood - .16, away);
    float fresh = smoothstep(.22, 0., abs(uBlood - .1 - away));
    light *= 1. - .35 * come * smoothstep(.1, .9, veins);
    light += veins * come * (vec3(1., .1, .04) * (.55 + .5 * uBeat) + vec3(1., .36, .14) * fresh * .7);
    light *= disc * (1. - .2 * pow(away, 6.));
  }
  vec3 air = mix(vec3(.62, .7, .95) * .34, vec3(1., .1, .05) * (.62 + .2 * uBeat), uRed);
  // It shines on the side that is lit.
  float shines = mix(smoothstep(-.9, 1.1, dot(at / max(away, .001), uFrom.xy) + uFrom.z), 1., uRed);
  float haze = (.62 * exp(-far * 5.5) + .3 * exp(-far * 1.5)) * (1. - disc) * shines;
  light += air * haze;
  // In the end, the die takes all of it back.
  float kept = smoothstep(uKept, uKept - .45, away);
  light *= uLit * kept;

  // Long clouds go past, lit from behind.
  vec2 wind = vec2(vAt.x * .021 - uClock * .022, vAt.y * .07 + .13);
  float puffs = texture2D(uClouds, wind + .05 * (texture2D(uClouds, wind * 2.3).rg - .5)).r + .16 * (texture2D(uClouds, wind * vec2(5., 4.)).g - .5);
  // They keep clear of the middle.
  float much = uCover * mix(.3, 1., smoothstep(.25, 1.1, length(at * vec2(.35, 1.))));
  float cover = smoothstep(.53, .74, puffs) * much;
  float rim = smoothstep(.48, .56, puffs) * smoothstep(.7, .56, puffs) * much;
  float near = exp(-max(0., away - .7) * 1.5);
  light = mix(light, mix(vec3(.05, .055, .08), vec3(.09, .012, .014), uRed) * (.5 + near) * uLit, cover * .86);
  light += mix(vec3(.5, .56, .7), vec3(1., .2, .09), uRed) * rim * near * .34 * uLit;

  // Behind all of it, the same sky as that of the other eclipse. It reddens as well.
  vec3 gas = disc < 1. ? nebulaAt(vAt, uClock) * (1. - disc) * uShade * .8 : vec3(0.);
  light += mix(gas, vec3(dot(gas, vec3(.8, .5, .5)), gas.g * .3, gas.b * .28), uRed) * (1. - .6 * cover);

  float dark = uShade * mix(mix(.86, .92, smoothstep(2., 9., reach)), .97, disc * uLit * kept);
  float lit = min(1., max(light.r, max(light.g, light.b)));
  gl_FragColor = vec4(vec3(.025, .008, .014) * dark * (1. - lit) + light, 1. - (1. - dark) * (1. - lit));
}`;

/** The die burns away, and there is a moon under it. It takes the colour that `tint` gives to it. */
function uncoverMoon(theatre: Theatre, tint: (seconds: number, color: MeshPhysicalMaterial['color']) => void) {
  const { body, renew } = theatre;
  const die = skinOf(body);
  if (!die) return;
  const uniforms = { uBurnt: { value: 0 } };
  const fires = die.material.map((matter) => burning(matter, uniforms, ['1., .42, .06', '1., .9, .6']));
  const sun = new Mesh(die.geometry, fires);
  /** Its own copy of the matter of the moon: the other dice keep theirs as it is. */
  let moon: MeshPhysicalMaterial[] = [];
  const release = { dispose: () => moon.forEach((matter) => matter.dispose()) };
  theatre.put(sun, { order: 1 }, [...fires, release], (seconds) => {
    if (!moon.length && seconds >= DIES) {
      renew();
      moon = die.material.map((matter) => Object.assign(matter.clone() as MeshPhysicalMaterial, {
        onBeforeCompile: matter.onBeforeCompile, customProgramCacheKey: matter.customProgramCacheKey,
      }));
      die.material = moon;
    }
    sun.visible = seconds >= DIES && seconds < DEAD;
    uniforms.uBurnt.value = WHOLE + (BURNT - WHOLE) * clamp01((seconds - DIES) / (DEAD - DIES));
    sun.position.copy(body.position);
    sun.quaternion.copy(body.quaternion).multiply(die.quaternion);
    // Around it, by a hair.
    sun.scale.copy(body.scale).multiplyScalar(1.014);
    moon.forEach(({ color, emissive }) => {
      tint(seconds, color);
      emissive?.copy(color);
    });
  });
}

/** How strongly it beats: sudden, then it takes its time. */
const beatAt = (seconds: number) => BEATS.reduce((sum, at) => sum + (seconds > at ? Math.min(1, (seconds - at) / 0.07) * Math.exp(-6.5 * Math.max(0, seconds - at - 0.07)) : 0), 0);
/** How far the blood has gone, in radii of the moon: a leap at each beat. */
const bloodAt = (seconds: number) => 0.2 + BEATS.reduce((sum, at, index) => sum + [0.36, 0.34, 0.36][index] * (1 - (1 - clamp01((seconds - at) / 0.36)) ** 3), 0);

/** The counterpart of the eclipse of the sun, for a natural 1: that of the moon. */
export const bloodMoon: Triumph = (theatre) => {
  const { put, x, y } = theatre;
  theatre.lasts(OVER);
  const beat = (seconds: number) => beatAt(seconds) * (1 - ease((seconds - SETS) / 0.4));
  theatre.lead((seconds) => {
    // A start, no more.
    const start = Math.exp(-9 * seconds);
    return {
      lift: 0.3 * envelope(seconds, [0.2, 0.9, SETS, OVER - 0.1]), turn: Math.sin(seconds * 50) * 0.05 * start, x: Math.sin(seconds * 70) * 0.05 * start, size: 1 + 0.07 * beat(seconds),
    };
  });
  theatre.strike(...BEATS.map((at) => ({ at, shake: 0.035 })));
  const red = (seconds: number) => ease((seconds - FULL) / (REDDENS - FULL));

  const held = <Kind>(value: Kind) => ({ value });
  const uniforms = {
    uSpan: held(new Vector2(1, 1)), uCentre: held(new Vector2(x, y)), uClouds: held(cloudMapOnce()), uGround: held(moonMapOnce()), uClock: held(0), uMoon: held(1), uLit: held(0), uShade: held(0), uFrom: held(new Vector3()), uEarth: held(new Vector2()), uRed: held(0), uBlood: held(0), uBeat: held(0), uCover: held(0), uKept: held(9),
  };
  const night = createPainting(NIGHT, uniforms, { vertexShader: FRAMED, meets: 'veil' });
  const sky = new Mesh(new PlaneGeometry(1, 1), night);
  const sizeFor = ({ width, height }: Span) => Math.min(MOON, width * 0.45, height / 2 - y + 0.9);
  put(sky, { isWide: true, order: -2, z: 0.002 }, [sky.geometry, night, uniforms.uClouds.value, uniforms.uGround.value], (seconds, span) => {
    uniforms.uSpan.value.set(span.width + 1, span.height + 1);
    sky.scale.set(span.width + 1, span.height + 1, 1);
    uniforms.uClock.value = seconds;
    uniforms.uBeat.value = beat(seconds);
    // It comes closer, slowly.
    uniforms.uMoon.value = sizeFor(span) * (0.93 + 0.07 * ease(seconds / OVER) + 0.012 * beat(seconds));
    uniforms.uLit.value = envelope(seconds, [0.34, 0.6, SETS + 0.32, SETS + 0.36]);
    uniforms.uShade.value = envelope(seconds, [0.05, 0.32, SETS + 0.3, OVER]);
    // Its phases, all of them in a second.
    const turned = -2.75 + 2.15 * ease((seconds - 0.34) / (FULL - 0.2));
    uniforms.uFrom.value.set(Math.sin(turned) * 0.94, 0.3, Math.cos(turned)).normalize();
    const comes = ease((seconds - FULL + 0.1) / (REDDENS - FULL + 0.3));
    uniforms.uEarth.value.set(-2.75 + 3 * comes, 1.1 - 1.2 * comes);
    uniforms.uRed.value = red(seconds);
    uniforms.uBlood.value = bloodAt(seconds);
    uniforms.uCover.value = envelope(seconds, [0.4, 1.1, SETS, SETS + 0.35]);
    uniforms.uKept.value = seconds < SETS - 0.15 ? 99 : 3.4 * (1 - ease((seconds - SETS + 0.15) / 0.48)) ** 1.4;
    sky.visible = uniforms.uShade.value > 0;
  });
  addStars(theatre, 46, (seconds) => 0.7 * envelope(seconds, [0.1, 0.4, 0.7, 1.1]));
  // The sun tries, and chokes.
  theatre.sheet({
    map: paintSpot('255 170 60', 0.1), additive: true, order: 0, z: 0.02,
  }, (seconds) => ({ width: 13 * ease(seconds / 0.2) * (1 - 0.92 * ease((seconds - DIES) / 0.34)), opacity: envelope(seconds, [0, 0.12, DIES, DIES + 0.4]) }));
  uncoverMoon(theatre, (seconds, color) => {
    const share = red(seconds);
    color.setRGB(1, 1 - 0.78 * share, 1 - 0.87 * share).multiplyScalar(1 + 0.45 * beat(seconds));
  });
  addBats(theatre, 14, 0.95);
  addAsh(theatre, 54, [0xff5a34, 0xff8a4a, 0xc81e10], (seconds) => envelope(seconds, [REDDENS - 0.2, REDDENS + 0.3, SETS, OVER - 0.1]));
};
