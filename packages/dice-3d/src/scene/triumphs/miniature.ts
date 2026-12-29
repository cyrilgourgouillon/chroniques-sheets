/** The frame of a miniature, with the point of a barb between its four lobes, and what is painted in it. Lengths are in die radii. */
export const MINIATURE = /* glsl */`
/** Under zero inside of the frame. */
float frameOf(vec2 at) {
  at = abs(at);
  if (at.y > at.x) at = at.yx;
  return min(length(at - vec2(1.72, 0.)) - 1.46, at.x - 1.8);
}
/** Its colour, then how much of it is gold. \`rise\` is the slope of what stands out. */
vec4 miniature(vec2 at, float off, float soft, vec3 pigment, vec3 second, out vec2 rise) {
  // Lozenges, one dark and one pale, with a flower of gold in each.
  vec2 woven = vec2(at.x + at.y, at.x - at.y) * 1.32, cell = fract(woven) - .5, rank = floor(woven);
  float isDark = mod(rank.x + rank.y, 2.), edge = .5 - max(abs(cell.x), abs(cell.y));
  float away = length(cell), petals = .13 + .05 * cos(atan(cell.y, cell.x) * 4.);
  float gold = max(smoothstep(soft * 2., 0., edge - .035), smoothstep(soft * 2., 0., away - petals) * smoothstep(-soft, soft, away - .045));
  vec3 color = mix(pigment * mix(.78, 1.28, isDark), vec3(0.), .35 * smoothstep(-1.1, -.4, off));
  // Where the die lies, it is plain and deep, with the gold of a halo around it.
  float around = length(at), ring = smoothstep(1.4 - soft, 1.4 + soft, around) * smoothstep(1.72 + soft, 1.72 - soft, around);
  gold = around < 1.56 ? ring : max(gold, ring);
  color = mix(color, pigment * .34, smoothstep(1.42 + soft, 1.42, around));
  rise = ring * (vec2(at.x, at.y) * -4.4 * (around - 1.56) + vec2(-at.y, at.x) * .3 * sin(atan(at.y, at.x) * 36.)) / max(around, .01);
  float line = max(smoothstep(soft + .014, .0, abs(around - 1.4)), smoothstep(soft + .014, .0, abs(around - 1.72)));
  // The frame, from the inside out: a thread of gold, a band of the other pigment with a white line, the leaf, and the ink around it.
  float band = smoothstep(-.52 - soft, -.52 + soft, off) * smoothstep(1.72 - soft, 1.72 + soft, around);
  color = mix(color, second, band);
  gold *= 1. - band;
  color = mix(color, vec3(.95, .92, .84), .85 * band * smoothstep(soft + .014, .0, abs(off + .4)));
  gold = max(gold, max(step(1.72, around) * smoothstep(soft + .02, .0, abs(off + .52)), smoothstep(-.28 - soft, -.28 + soft, off)));
  vec2 outward = vec2(dFdx(off), dFdy(off));
  rise = mix(rise, outward / max(length(outward), .00001) * -6. * (off + .14), smoothstep(-.29, -.26, off));
  float ink = max(smoothstep(soft + .014, .0, abs(off + .29)), smoothstep(-.03 - soft, -.03, off));
  ink = max(ink, line);
  return vec4(mix(color, vec3(.1, .05, .06), ink), gold * (1. - ink));
}`;

/** Gold leaf, for a slope and the way that the light comes from. */
export const GOLD_LEAF = /* glsl */`
vec3 goldLeaf(vec2 slope, vec3 toLight, float sweep) {
  vec3 facing = normalize(vec3(-slope, 1.));
  float lit = max(0., dot(facing, toLight)), gleam = pow(max(0., dot(facing, normalize(toLight + vec3(0., 0., 1.)))), 26.);
  vec3 color = mix(vec3(.42, .22, .05), vec3(.93, .69, .27), smoothstep(.1, .95, lit));
  return color + vec3(1., .88, .58) * (gleam * .55 + sweep * (.35 + .9 * lit * lit));
}`;
