export type Rgb = readonly [red: number, green: number, blue: number];
type Lab = readonly [lightness: number, a: number, b: number];

const channels = <T extends readonly number[]>(color: T, change: (channel: number, index: number) => number) => color.map(change) as unknown as T;

export const rgb = (hex: string): Rgb => channels([1, 3, 5] as const, (at) => Number.parseInt(hex.slice(at, at + 2), 16));

const toHex = (color: Rgb) => `#${color.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;

export const mix = (from: Rgb, to: Rgb, share: number): Rgb => channels(from, (channel, index) => Math.round(channel + (to[index] - channel) * share));

const toLinear = (channel: number) => (channel <= 10.31475 ? channel / 3294.6 : ((channel / 255 + 0.055) / 1.055) ** 2.4);
const fromLinear = (light: number) => {
  const channel = light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(channel * 255)));
};

/** OKLab: a step in lightness or in hue looks the same whatever the colour. */
function toLab(color: Rgb): Lab {
  const [red, green, blue] = channels(color, toLinear);
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  return [
    0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short,
    1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short,
    0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short,
  ];
}

function fromLab([lightness, a, b]: Lab): Rgb {
  const long = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    fromLinear(4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short),
    fromLinear(-1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short),
    fromLinear(-0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short),
  ];
}

export const inLab = (color: Rgb, change: (lab: Lab) => Lab) => fromLab(change(toLab(color)));

export function average(colors: Rgb[]): Rgb {
  return channels(colors[0], (_, index) => Math.round(colors.reduce((sum, color) => sum + color[index], 0) / colors.length));
}

/** A colour once in the shadow. */
export const shaded = (hex: string) => toHex(inLab(rgb(hex), ([lightness, a, b]) => [lightness * 0.56, a * 0.9 + 0.02, b * 0.7 - 0.01]));

export const isDark = (hex: string) => toLab(rgb(hex))[0] < 0.5;

/** A colour pulled toward another. */
export const tinted = (hex: string, toward: string, share: number) => toHex(mix(rgb(hex), rgb(toward), share));
