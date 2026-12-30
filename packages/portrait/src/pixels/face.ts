import { isDark } from '@chroniques/common/pixels';
import {
  GOLD, INK, LIGHT, SHADOW, type Layer,
} from './layers';
import { dragonMood, moodLayers, type Mood } from './mood';

export type FaceShape = 'human' | 'elf' | 'dwarf' | 'gnome' | 'halfling' | 'orc' | 'tiefling' | 'dragonborn';
/** Wincing, the character shuts them tight: > <. */
export type Eyes = 'open' | 'shut' | 'happy' | 'wincing';
export type Glasses = 'none' | 'clear' | 'sun' | 'monocle' | 'patch' | 'mask';

const EYES: Record<Eyes, (glint: string, dark: boolean) => Layer[]> = {
  open: (glint, dark) => [
    [INK, 'M18 16h3v3h-3ZM27 16h3v3h-3Z'],
    // On a dark skin, the whites of the eyes tell where they look.
    [glint, dark ? 'M18 16h1v2h-1ZM20 17h1v1h-1ZM27 16h1v2h-1ZM29 17h1v1h-1Z' : 'M18 16h1v1h-1ZM27 16h1v1h-1Z'],
  ],
  shut: () => [[INK, 'M18 17h3v1h-3ZM27 17h3v1h-3Z']],
  happy: () => [[INK, 'M18 17h1v1h-1ZM19 16h1v1h-1ZM20 17h1v1h-1ZM27 17h1v1h-1ZM28 16h1v1h-1ZM29 17h1v1h-1Z']],
  wincing: () => [[INK, 'M18 16h2v1h-2ZM20 17h1v1h-1ZM18 18h2v1h-2ZM28 16h2v1h-2ZM27 17h1v1h-1ZM28 18h2v1h-2Z']],
};

/** Round ears, or the pointed ones of elves and tieflings. */
const ears = (pointed: boolean, skin: string, shade: string): Layer[] => (pointed ? [
  [INK, 'M7 12h4v1h3v2h3v7h-4v-2h-3v-2H8v-3H7ZM37 12h4v3h-1v3h-2v2h-3v2h-4v-7h3v-2h3Z'],
  [skin, 'M8 13h3v1h3v2h3v5h-3v-2h-3v-2H9v-2H8ZM37 13h3v2h-1v2h-2v2h-3v2h-3v-5h3v-2h3Z'],
  [shade, 'M10 15h3v1h2v3h-2v-2h-2v-1h-1ZM35 15h3v2h-2v2h-3v-3h2Z', 0.46],
] : [
  [INK, 'M11 14h5v7h-4v-2h-1ZM32 14h5v5h-1v2h-4Z'],
  [skin, 'M12 15h4v5h-3v-2h-1ZM32 15h4v3h-1v2h-3Z'],
  [shade, 'M13 16h2v3h-1v-2h-1ZM33 16h2v1h-1v2h-1Z', 0.48],
]);

const HORNS: Layer[] = [
  [INK, 'M10 2h3v2h2v2h3v2h2v3h-6V9h-2V7h-2ZM35 2h3v5h-2v2h-2v2h-6V8h2V6h3V4h2Z'],
  ['#a86f63', 'M11 3h1v2h2v2h3v2h-3V8h-1V6h-2ZM36 3h1v3h-2v2h-1v1h-3V7h3V5h2Z'],
  ['#dfab87', 'M11 3h1v2h-1ZM36 3h1v2h-1ZM14 7h2v1h-2ZM32 7h2v1h-2Z'],
];

interface Face {
  shape: FaceShape;
  skin: string;
  /** The skin in the shadow. */
  shade: string;
  hair: string;
  eyes: Eyes;
  /** Without one, the usual face of the species. */
  mood?: Mood;
}

const DRAGON_EYES: Record<Eyes, Layer[]> = {
  open: [
    ['#ffcf4d', 'M18 16h3v3h-3ZM27 16h3v3h-3Z'],
    [INK, 'M19 16h1v3h-1ZM28 16h1v3h-1ZM17 15h4v1h-4ZM27 15h4v1h-4Z'],
  ],
  shut: EYES.shut('', false),
  happy: EYES.happy('', false),
  wincing: EYES.wincing('', false),
};

/** Horns swept back, fins on the cheeks and a broad muzzle. */
const dragonLayers = ({ skin, shade, eyes }: Face): Layer[] => [
  [INK, 'M9 12h2v1h2v2h1v6h-2v-1h-2v-2h1v-1H9v-2h1v-1H9ZM39 12h-2v1h-2v2h-1v6h2v-1h2v-2h-1v-1h2v-2h-1v-1h1Z'],
  [skin, 'M10 13h1v1h2v5h-1v-1h-1v-1h1v-1h-1v-1h-1ZM38 13h-1v1h-2v5h1v-1h1v-1h-1v-1h1v-1h1Z'],
  [shade, 'M11 15h2v1h-2ZM12 17h1v1h-1ZM35 15h2v1h-2ZM35 17h1v1h-1Z', 0.6],
  // The skull, narrow at the top, and the jaw.
  [INK, 'M17 6h14v1h2v2h1v4h2v7h-2v2h-1v2h-2v2h-3v1h-8v-1h-3v-2h-2v-2h-1v-2h-2v-7h2V9h1V7h2Z'],
  [skin, 'M17 7h14v1h1v2h1v4h2v5h-2v2h-1v2h-2v2h-3v1h-6v-1h-3v-2h-2v-2h-1v-2h-2v-5h2v-4h1V8h1Z'],
  [shade, 'M31 8h1v2h1v4h2v5h-2v2h-1v2h-2v2h-3v1h-3v-1h2v-2h3v-3h2v-7h-1ZM13 17h2v2h-2Z', 0.36],
  [LIGHT, 'M18 8h5v1h-5ZM16 10h1v4h-1Z', 0.36],
  // Scales on the forehead, and the ridge that runs down to the nostrils.
  [shade, 'M20 10h2v1h-2ZM26 10h2v1h-2ZM18 12h2v1h-2ZM28 12h2v1h-2ZM22 8h1v1h-1ZM25 8h1v1h-1Z', 0.5],
  [LIGHT, 'M23 10h2v9h-2Z', 0.3],
  [shade, 'M25 11h1v8h-1Z', 0.4],
  // The muzzle comes forward: it catches the light, and throws its shadow on the jaw.
  [LIGHT, 'M20 19h8v1h1v3h-10v-3h1Z', 0.3],
  [INK, 'M20 20h1v1h-1ZM27 20h1v1h-1Z'],
  [shade, 'M18 22h1v1h10v-1h1v2h-1v1h-10v-1h-1Z'],
  [LIGHT, 'M20 24h1v1h-1ZM27 24h1v1h-1Z', 0.95],
  // Horns.
  [INK, 'M9 2h3v1h1v2h2v2h2v4h-3v-1h-2V8h-2V6H9ZM39 2h-3v1h-1v2h-2v2h-2v4h3v-1h2V8h2V6h1Z'],
  ['#d9c096', 'M10 3h1v1h1v2h2v2h2v2h-2V9h-2V7h-1V5h-1ZM38 3h-1v1h-1v2h-2v2h-2v2h2V9h2V7h1V5h1Z'],
  ['#fff1cf', 'M10 3h1v2h-1ZM12 6h1v1h-1ZM37 3h1v2h-1ZM35 6h1v1h-1Z'],
  ...DRAGON_EYES[eyes],
];

/** The head, on which the hair grows. */
export function headLayers(face: Face): Layer[] {
  const { shape, skin, shade } = face;
  if (shape === 'dragonborn') return dragonLayers(face);
  return [
    ...ears(shape === 'elf' || shape === 'tiefling', skin, shade),
    // Face, jaw and neck.
    [INK, 'M16 8h16v2h3v12h-2v2h-3v2h-3v2h-6v-2h-3v-2h-3v-2h-2V10h3Z'],
    [skin, 'M16 9h16v2h2v11h-2v2h-3v1h-3v2h-4v-2h-3v-1h-3v-2h-2V11h2Z'],
    [shade, 'M32 13h2v9h-2v2h-3v1h-3v2h-4v-2h-3v-1h10v-2h3Z', 0.32],
    [LIGHT, 'M16 13h5v1h-5ZM15 17h2v4h-2ZM18 19h3v1h-3Z', 0.34],
    ...(shape === 'tiefling' ? HORNS : []),
  ];
}

/** Eyebrows, eyes, nose and mouth, always in view, and the beard around them. */
export function featureLayers({
  shape, skin, shade, hair, eyes, mood,
}: Face, beard: Layer[]): Layer[] {
  if (shape === 'dragonborn') return mood ? [...dragonMood(mood, { skin, shade, eyes }), ...beard] : beard;
  const orcish = shape === 'orc';
  const felt = mood && moodLayers(mood, {
    shape, shade, hair, eyes, bearded: beard.length > 0,
  });
  return [
    ...(felt ? [] : [[hair, orcish ? 'M17 14h4v1h1v1h-4v-1h-1ZM27 15h1v-1h4v1h-1v1h-4Z' : 'M18 14h3v1h-3ZM27 14h3v1h-3Z']] as Layer[]),
    ...EYES[eyes](shape === 'tiefling' ? '#f3ba69' : LIGHT, isDark(skin)),
    ...(felt?.brows ?? []),
    [shade, 'M23 18h2v2h-2Z', 0.58],
    [LIGHT, 'M23 18h1v1h-1Z', 0.55],
    ...(felt ? [] : [[shade, orcish ? 'M21 22h6v1h-6Z' : 'M21 21h1v1h4v-1h1v1h-1v1h-4v-1h-1Z']] as Layer[]),
    ...beard,
    ...(felt?.mouth ?? []),
    ...(orcish ? [[LIGHT, 'M18 20h1v1h1v3h-2ZM29 20h1v4h-2v-3h1Z']] as Layer[] : []),
    ...(shape === 'halfling' ? [['#a95d4d', 'M17 19h1v1h-1ZM19 20h1v1h-1ZM28 20h1v1h-1ZM30 19h1v1h-1Z', 0.72]] as Layer[] : []),
  ];
}

/** Around the forehead, under the hat. */
export const BANDAGE: Layer[] = [
  ['#f3ead6', 'M14 12h20v1h-20Z'],
  ['#cbb9a0', 'M14 13h20v1h-20Z'],
  ['#c02a3c', 'M27 12h2v1h-2ZM28 13h1v1h-1Z'],
];

/** On the cheek and through the clothes. */
export const WOUNDS: Layer[] = [
  ['#c02a3c', 'M30 19h2v1h-2ZM31 20h1v1h-1ZM32 21h1v1h-1Z'],
  ['#a81f35', 'M14 34h1v1h-1ZM15 35h1v1h-1ZM16 36h1v1h-1ZM31 33h1v1h-1ZM32 34h1v1h-1ZM30 39h1v1h-1ZM31 40h1v1h-1Z'],
];

export const GLASSES: Record<Glasses, Layer[]> = {
  none: [],
  clear: [
    // Stepped rims with an opening over each eye.
    ['#4b2b30', 'M17 14h5v1h1v1h2v-1h1v-1h5v1h1v1h2v1h-2v2h-1v1h-5v-1h-1v-2h-2v2h-1v1h-5v-1h-1v-2h-2v-1h2v-1h1ZM17 16v3h5v-3h-1v-1h-3v1ZM26 16v3h5v-3h-1v-1h-3v1Z'],
    ['#e9b875', 'M18 14h3v1h-3ZM27 14h3v1h-3ZM23 16h2v1h-2ZM18 19h3v1h-3ZM27 19h3v1h-3Z'],
    ['#c9eaff', 'M17 16h1v2h-1ZM26 16h1v2h-1Z', 0.36],
  ],
  sun: [
    [INK, 'M14 15h20v2h-2v2h-1v1h-5v-1h-1v-2h-2v2h-1v1h-5v-1h-1v-2h-2Z'],
    ['#31435c', 'M17 16h5v3h-4v-1h-1ZM26 16h5v2h-1v1h-4Z'],
    ['#8daebd', 'M17 16h3v1h-2v1h-1ZM26 16h3v1h-2v1h-1Z'],
  ],
  monocle: [
    ['#c9eaff', 'M26 15h5v5h-5Z', 0.3],
    ['#e9b04a', 'M27 14h3v1h1v1h1v3h-1v1h-1v1h-3v-1h-1v-1h-1v-3h1v-1h1ZM27 15v1h-1v3h1v1h3v-1h1v-3h-1v-1Z'],
    [GOLD, 'M31 20h1v2h-1ZM32 22h1v2h-1ZM33 24h1v3h-1Z'],
  ],
  patch: [
    [INK, 'M14 12h3v1h4v1h4v1h7v-1h2v2h-2v3h-1v1h-4v-1h-1v-3h-1v-1h-4v-1h-4v-1h-3Z'],
    ['#4d5364', 'M27 16h3v1h-3Z'],
  ],
  mask: [
    [INK, 'M14 18h20v5h-2v2h-3v2h-10v-2h-3v-2h-2Z'],
    ['#4a5068', 'M14 19h20v3h-2v2h-3v2h-10v-2h-3v-2h-2Z'],
    [LIGHT, 'M15 19h17v1h-17ZM18 22h4v1h-4Z', 0.28],
    [SHADOW, 'M23 21h1v4h-1ZM28 22h3v1h-3ZM26 24h2v1h-2Z', 0.4],
  ],
};

/** Over the eyes, knotted behind the head. */
export const BLINDFOLD: Layer[] = [
  ['#e4dcc8', 'M14 15h20v4h-20ZM34 15h2v1h2v4h-1v-3h-3Z'],
  ['#b3a68c', 'M14 18h20v1h-20ZM22 16h4v1h-4Z'],
];
