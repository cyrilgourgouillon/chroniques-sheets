import {
  INK, LIGHT, SHADOW, GOLD, type Layer,
} from './layers';
import { known, weaponLayers } from './outfit';

const WOOD = '#78513a';
const STEEL = '#cbd5d9';
type Side = 'left' | 'right' | 'both';
interface Item {
  /** The hand that holds it when it comes alone. */
  side: Side;
  /** What its colour paints, and that colour when nobody chose another. */
  color?: string;
  /** Drawn for the hand on the right of the picture, or for both. */
  draw: (color: string) => Layer[];
}

/** From one hand to the other: the contour is turned over, column by column. */
const flip = (contour: string) => contour.replace(/([MHh])\s*(-?\d+)/g, (_, command: string, x: string) => `${command}${command === 'h' ? -Number(x) : 48 - Number(x)}`);
const mirrored = (layers: Layer[]): Layer[] => layers.map(([fill, contour, opacity]) => (opacity === undefined ? [fill, flip(contour)] : [fill, flip(contour), opacity]));

/** The objects that came first. Their drawings, and the hand that holds them, do not change. */
const former = (name: string, side: Side, color?: string): Item => ({ side, color, draw: (paint) => (side === 'left' ? mirrored(weaponLayers(name, paint)) : weaponLayers(name, paint)) });

const ITEMS: Record<string, Item> = {
  axe: former('axe', 'left'),
  sword_one: former('sword_one', 'right'),
  sword_two: former('sword_two', 'right'),
  bow: former('bow', 'both'),
  sword_shield: former('sword_shield', 'both', 'shirt'),
  boxing: former('boxing', 'both'),
  staff: former('staff', 'right'),
  dagger: {
    side: 'right',
    draw: () => [[STEEL, 'M38 26h2v10h-2Z'], ['#e4ebeb', 'M38 24h1v3h-1Z'], [GOLD, 'M36 36h6v1h-6Z'], [WOOD, 'M38 37h2v5h-2Z'], [GOLD, 'M38 42h2v1h-2Z']],
  },
  shield: {
    side: 'left',
    color: 'shirt',
    draw: (color) => [['#d09a3d', 'M34 30h11v9h-1v2h-2v2h-5v-2h-2v-2h-1Z'], [color, 'M36 32h7v7h-1v1h-1v1h-3v-1h-1v-1h-1Z'], [LIGHT, 'M36 32h7v1h-7ZM36 33h1v5h-1Z', 0.4], ['#f2dba9', 'M39 33h1v7h-1ZM37 35h5v1h-5Z']],
  },
  hammer: {
    side: 'left',
    draw: () => [[WOOD, 'M38 30h2v14h-2Z'], ['#8a949c', 'M34 25h10v6h-10Z'], ['#d7dedd', 'M34 25h10v2h-10Z'], ['#5f6a75', 'M34 30h10v1h-10ZM38 27h2v4h-2Z']],
  },
  fork: {
    side: 'right',
    draw: () => [['#8d6144', 'M40 15h2v37h-2Z'], ['#aeb8b9', 'M36 6h2v7h-2ZM40 6h2v7h-2ZM44 6h2v7h-2ZM36 13h10v2h-10Z'], ['#e4ebeb', 'M36 6h1v7h-1ZM40 6h1v7h-1ZM44 6h1v7h-1Z']],
  },
  torch: {
    side: 'right',
    color: '#f47a26',
    draw: (color) => [[WOOD, 'M38 28h2v16h-2Z'], ['#4d3a30', 'M37 26h4v3h-4Z'], [color, 'M38 14h1v2h1v2h1v1h1v5h-1v2h-4v-2h-1v-5h1v-2h1Z'], [LIGHT, 'M38 19h1v1h1v4h-2v-1h-1v-3h1Z', 0.75]],
  },
  lantern: {
    side: 'right',
    color: '#ffd45e',
    draw: (color) => [['#4d5364', 'M37 29h5v1h1v2h-1v-2h-5v2h-1v-2h1ZM35 32h9v10h-9Z'], [color, 'M37 34h5v6h-5Z'], ['#fffbe8', 'M38 35h3v3h-3Z', 0.7], ['#2f3444', 'M35 41h9v1h-9ZM35 33h9v1h-9Z']],
  },
  mug: {
    side: 'right',
    color: '#a8713f',
    draw: (color) => [[color, 'M36 32h6v8h-6ZM42 33h3v5h-3v-1h2v-3h-2Z'], [SHADOW, 'M36 37h6v1h-6ZM41 33h1v7h-1Z', 0.4], [LIGHT, 'M37 33h1v4h-1Z', 0.4], ['#fff6e0', 'M35 29h8v3h-1v1h-2v-1h-5Z']],
  },
  basket: {
    side: 'left',
    color: '#c99a58',
    draw: (color) => [[color, 'M35 31h9v1h1v6h-1v-6h-9v6h-1v-6h1Z'], ['#c9473f', 'M40 35h3v3h-3Z'], ['#7fae4a', 'M36 34h3v4h-3Z'], ['#efc98a', 'M39 33h2v5h-2Z'], [color, 'M34 38h11v6h-11Z'], [SHADOW, 'M34 40h11v1h-11ZM36 42h2v1h-2ZM40 42h2v1h-2Z', 0.4], [LIGHT, 'M34 38h11v1h-11Z', 0.35]],
  },
  book: {
    side: 'left',
    color: '#8c3b3b',
    draw: (color) => [[color, 'M34 31h10v11h-10Z'], ['#f3ead2', 'M34 32h1v9h-1Z'], [LIGHT, 'M35 31h9v1h-9Z', 0.3], [SHADOW, 'M43 32h1v10h-1Z', 0.4], [GOLD, 'M37 34h4v4h-4Z'], [color, 'M38 35h2v2h-2Z']],
  },
  scroll: {
    side: 'left',
    color: '#b84f48',
    draw: (color) => [['#f0dfb4', 'M37 29h4v13h-4Z'], [SHADOW, 'M40 29h1v13h-1Z', 0.25], ['#8d6144', 'M36 28h6v2h-6ZM36 41h6v2h-6Z'], [color, 'M37 34h4v2h-4ZM38 36h1v3h-1Z']],
  },
  potion: {
    side: 'right',
    color: '#a04be0',
    draw: (color) => [['#8d6144', 'M38 28h2v2h-2Z'], ['#d7eef0', 'M37 30h4v1h-1v3h-2v-3h-1Z'], [color, 'M36 34h6v1h1v5h-1v1h-6v-1h-1v-5h1Z'], [LIGHT, 'M36 35h1v3h-1ZM37 35h2v1h-2Z', 0.75], [SHADOW, 'M36 40h6v1h-6Z', 0.3]],
  },
  purse: {
    side: 'left',
    color: '#8b5e3c',
    draw: (color) => [[color, 'M37 32h4v2h-4ZM36 35h6v1h1v6h-1v1h-6v-1h-1v-6h1Z'], [GOLD, 'M36 34h6v1h-6Z'], [LIGHT, 'M36 36h1v4h-1Z', 0.35], [SHADOW, 'M36 42h6v1h-6Z', 0.35], ['#ffd45e', 'M38 37h2v1h1v2h-1v1h-2v-1h-1v-2h1Z']],
  },
  lute: {
    side: 'both',
    color: '#c98443',
    draw: (color) => [[INK, 'M18 33h9v1h1v2h9v-2h4v5h-4v-1h-9v4h-1v1h-9v-1h-1v-8h1Z'], [color, 'M18 34h9v1h1v6h-1v1h-9v-1h-1v-6h1Z'], [LIGHT, 'M18 34h8v1h-8ZM17 35h1v4h-1Z', 0.35], ['#3a2418', 'M21 36h3v3h-3Z'], ['#7a5236', 'M27 36h10v2h-10ZM37 35h3v3h-3Z'], ['#f3ead2', 'M19 37h18v1h-18Z', 0.6]],
  },
};

const other = (side: Side): Side => (side === 'left' ? 'right' : 'left');
export const holdsBoth = (name: string) => known(ITEMS, name)?.side === 'both';
export const canBePainted = (name: string) => Boolean(known(ITEMS, name)?.color);
/** A shield wears the colour of the top, until it is given another. */
export const isOfTheTop = (name: string) => known(ITEMS, name)?.color === 'shirt';
/** The colour of an object that nobody has painted. */
export const makingColor = (name: string) => (isOfTheTop(name) ? undefined : known(ITEMS, name)?.color);

/** The codes of the two objects. Without a colour, each has that of its making. */
export interface Held {
  main: string;
  mainColor?: string;
  second: string;
  secondColor?: string;
}

/** What the hands hold. The second object goes in the hand that the first one leaves free. */
export function heldLayers({
  main, mainColor, second, secondColor,
}: Held, shirt: string): Layer[] {
  const drawn = (name: string, color = isOfTheTop(name) ? shirt : makingColor(name) ?? '', side = known(ITEMS, name)?.side): Layer[] => {
    const layers = known(ITEMS, name)?.draw(color) ?? [];
    return side === 'left' ? mirrored(layers) : layers;
  };
  const first = known(ITEMS, main);
  const isAlone = holdsBoth(main) || holdsBoth(second);
  return [...(isAlone ? [] : drawn(second, secondColor, first && other(first.side))), ...drawn(main, mainColor)];
}
