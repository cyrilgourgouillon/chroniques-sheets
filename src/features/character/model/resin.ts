import { marble } from '@/features/dice/model/gems';

type Rgb = [red: number, green: number, blue: number];

const SIZE = { width: 640, height: 150 };
const BLACK: Rgb = [0, 0, 0];

const readColor = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)) as Rgb;
const mix = (from: Rgb, to: Rgb, share: number) => from.map((channel, index) => channel + (to[index] - channel) * share) as Rgb;
/** Too light for the white words of the band. */
const isPale = (color: Rgb) => color[0] + color[1] + color[2] > 330;

/** The bars and the stone of the theme: with these two, no theme has the band of another. */
const readTheme = (host: Element) => {
  const styles = getComputedStyle(host);
  return ['--toolbar-start', '--toolbar-end', '--stone', '--stone-lit'].map((token) => readColor(styles.getPropertyValue(token).trim().replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3')));
};

/** Cuts the band out of the resin of the dice: the colour of the bars on the left, where the name is read, that of the d20 on the right. */
export function paintResin(canvas: HTMLCanvasElement, host: Element, size = SIZE) {
  const context = canvas.getContext('2d');
  const [start, end, stone, lit] = readTheme(host);
  if (!context || [start, end, stone, lit].some((color) => color.some(Number.isNaN))) return;
  const stops = [
    isPale(start) ? mix(stone, BLACK, 0.7) : mix(start, BLACK, 0.3),
    isPale(end) ? mix(stone, BLACK, 0.45) : mix(end, stone, 0.3),
    stone,
    mix(stone, lit, 0.2),
  ];
  Object.assign(canvas, size);
  const { width, height } = size;
  const image = context.createImageData(width, height);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const across = (pixel % width) / width;
    const x = ((pixel % width) / height) * 0.95;
    const y = (Math.floor(pixel / width) / height) * 0.95;
    const depth = 0.27 + across * 0.42 - y * 0.12 + marble(x, y, 0.4 + across) * 0.2;
    const position = Math.min(0.999, Math.max(0, depth)) * (stops.length - 1);
    const from = Math.floor(position);
    const blend = position - from;
    const color = mix(stops[from], stops[from + 1], blend * blend * (3 - 2 * blend));
    image.data.set([...color, 255], pixel * 4);
  }
  context.putImageData(image, 0, 0);
}
