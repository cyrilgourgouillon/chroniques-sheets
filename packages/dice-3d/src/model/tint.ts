export type Channels = readonly [red: number, green: number, blue: number];
export const channelsOfHex = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255) as unknown as Channels;

/** In degrees, whatever the scale of the channels. */
export function hueOf([red, green, blue]: Channels) {
  const [most, least] = [Math.max(red, green, blue), Math.min(red, green, blue)];
  if (most === least) return 0;
  let sixth = (green - blue) / (most - least);
  if (most === green) sixth = 2 + (blue - red) / (most - least);
  else if (most === blue) sixth = 4 + (red - green) / (most - least);
  return (sixth * 60 + 360) % 360;
}

/** How the colours of a set become those of a gem, in degrees: the hues around `from` move by `shift`. The others, such as the gold that mends or the red ink of a teacher, stay as they are. */
export interface Tint { from: number; shift: number; reach: number }

/** Past its reach, a tint fades out over this much. */
export const FADES = 14;

/** From the hue of a set to that of a colour. */
export const tintTowards = (hex: string, [from, reach]: readonly [hue: number, reach: number]): Tint => ({ from, reach, shift: ((hueOf(channelsOfHex(hex)) - from + 540) % 360) - 180 });

const ease = (share: number) => share * share * (3 - 2 * share);

/** As deep, as pale and as vivid as before. The shader of the scenes does the same: see `scene/tinted.ts`. */
function moved(color: Channels, { from, shift, reach }: Tint): Channels {
  const [most, least] = [Math.max(...color), Math.min(...color)];
  const hue = hueOf(color);
  const away = Math.abs(((hue - from + 540) % 360) - 180);
  const next = (hue + shift * (1 - ease(Math.min(1, Math.max(0, (away - reach) / FADES)))) + 360) % 360;
  return [0, 240, 120].map((turn) => least + (most - least) * Math.min(1, Math.max(0, Math.abs((((next + turn) % 360) / 60) - 3) - 1))) as unknown as Channels;
}

const inBytes = (color: Channels) => color.map((channel) => Math.round(channel * 255));
const LIGHT = /^\d{1,3} \d{1,3} \d{1,3}$/;

/** The colours of a piece of style, written `#rrggbb` or `rgb(r g b`, or a light on its own, written `r g b`. */
export function recolored(text: string, tint: Tint | null): string {
  if (!tint) return text;
  const shift = (channels: readonly string[]) => inBytes(moved(channels.map((channel) => Number(channel) / 255) as unknown as Channels, tint)).join(' ');
  if (LIGHT.test(text)) return shift(text.split(' '));
  return text
    .replace(/(#|%23)([\da-f]{6})\b/gi, (_, mark: string, hex: string) => mark + inBytes(moved(channelsOfHex(`#${hex}`), tint)).map((channel) => channel.toString(16).padStart(2, '0')).join(''))
    .replace(/rgb\((\d{1,3}) (\d{1,3}) (\d{1,3})/g, (_, ...channels: string[]) => `rgb(${shift(channels.slice(0, 3))}`);
}
