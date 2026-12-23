import { closestGem, GEMS, marble } from '@/features/dice/model/gems';

type Rgb = [red: number, green: number, blue: number];

const SIZE = { width: 640, height: 150 };

const readColor = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)) as Rgb;
const mix = (from: Rgb, to: Rgb, share: number) => from.map((channel, index) => channel + (to[index] - channel) * share) as Rgb;

function hueOf([red, green, blue]: Rgb) {
  const high = Math.max(red, green, blue);
  const span = high - Math.min(red, green, blue);
  if (!span) return 0;
  if (high === red) return (((green - blue) / span) * 60 + 360) % 360;
  return high === green ? ((blue - red) / span) * 60 + 120 : ((red - green) / span) * 60 + 240;
}

/** Cuts the band out of the resin of the dice: dark on the left, where the name is read, lighter on the right. */
export function paintResin(canvas: HTMLCanvasElement, accent: string, size = SIZE) {
  const context = canvas.getContext('2d');
  if (!context || !/^#[\da-f]{6}$/i.test(accent)) return;
  const tint = readColor(accent);
  const [shade, deep, body, light] = GEMS[closestGem(hueOf(tint))].ramp.map(readColor);
  const stops = [
    mix(mix(shade, tint, 0.18), [0, 0, 0], 0.3),
    mix(deep, tint, 0.35),
    mix(body, tint, 0.4),
    mix(light, tint, 0.2),
  ];
  Object.assign(canvas, size);
  const { width, height } = size;
  const image = context.createImageData(width, height);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const across = (pixel % width) / width;
    const x = ((pixel % width) / height) * 0.95;
    const y = (Math.floor(pixel / width) / height) * 0.95;
    const depth = 0.3 + across * 0.3 - y * 0.12 + marble(x, y, 0.4 + across) * 0.2;
    const position = Math.min(0.999, Math.max(0, depth)) * (stops.length - 1);
    const from = Math.floor(position);
    const blend = position - from;
    const color = mix(stops[from], stops[from + 1], blend * blend * (3 - 2 * blend));
    image.data.set([...color, 255], pixel * 4);
  }
  context.putImageData(image, 0, 0);
}
