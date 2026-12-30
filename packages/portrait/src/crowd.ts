import {
  raceOf, sceneFor, textOf, usualOf, type Fields,
} from './appearance';
import { HAIRSTYLES, RACES } from './choices';
import { readPortrait } from './format';
import {
  nameIn, say, type Answer, type Language,
} from './names';
import type { FaceShape } from './pixels/face';
import { holdsBoth } from './pixels/held';

const one = <Value>(...from: readonly Value[]): Value => from[Math.floor(Math.random() * from.length)];
const maybe = (chance: number) => Math.random() < chance;

/** Said several times, an answer comes more often. */
const NATURAL_SKINS = ['porcelain', 'fair', 'fair', 'tan', 'amber', 'brown', 'ebony'];
const SKINS: Partial<Record<FaceShape, readonly string[]>> = {
  orc: ['default', 'default', 'moss', 'teal', 'charcoal'],
  tiefling: ['default', 'default', 'crimson', 'plum', 'ocean', 'rose'],
  dragonborn: ['default', 'default', 'crimson', 'ocean', 'gold', 'silver', 'copper', 'teal', 'charcoal'],
};
const NATURAL_HAIR = ['black', 'black', 'brown', 'brown', 'chestnut', 'blond', 'ash', 'copper', 'silver', 'white'];
const HAIR: Partial<Record<FaceShape, readonly string[]>> = {
  elf: [...NATURAL_HAIR, 'default', 'teal'],
  gnome: [...NATURAL_HAIR, 'default', 'pink', 'blue'],
  tiefling: ['default', 'black', 'plum', 'burgundy', 'white', 'blue'],
  orc: ['default', 'black', 'black', 'brown', 'silver'],
};
const USUAL_BEARDS = ['none', 'none', 'stubble', 'mustache', 'goatee', 'short', 'full', 'long'];
const BEARDS: Partial<Record<FaceShape, readonly string[]>> = {
  dwarf: ['full', 'long', 'braided', 'braided', 'short'], elf: ['none', 'none', 'none', 'goatee'], halfling: ['none', 'none', 'stubble', 'mustache'],
};

/** Who they are, before their trade. */
function body(race: FaceShape, isFeminine: boolean) {
  const isShaven = isFeminine && !(race === 'dwarf' && maybe(0.25));
  return {
    avatar_race: race,
    avatar_gender: isFeminine ? 'female' : 'male',
    avatar_mood: one('smile', 'smile', 'neutral', 'neutral', 'sulk'),
    avatar_skin_color: one(...(SKINS[race] ?? NATURAL_SKINS)),
    avatar_hair_color: one(...(HAIR[race] ?? NATURAL_HAIR)),
    avatar_hair_style: isFeminine ? one('long', 'long', 'braids', 'bun', 'ponytail', 'curly', 'short') : one(...HAIRSTYLES.map(({ value }) => value), 'short', 'short', 'curly'),
    avatar_beard_style: isShaven ? 'none' : one(...(BEARDS[race] ?? USUAL_BEARDS)),
  };
}

interface Outfit {
  hat?: string;
  hatColor?: string;
  gaze?: string;
  shirt: string;
  shirtColor: string;
  bottom: string;
  bottomColor: string;
  over?: string;
  overColor?: string;
  main?: string;
  mainColor?: string;
  second?: string;
  secondColor?: string;
  place: string;
}

/** What somebody lives from: it tells their clothes, their tools and where they are met. */
export interface Trade extends Answer {
  dress: (isFeminine: boolean) => Outfit;
}

const skirtOr = (isFeminine: boolean, ...others: string[]) => (isFeminine && maybe(0.6) ? 'longskirt' : one(...others));
const LIVELY = ['crimson', 'plum', 'ocean', 'teal', 'gold', 'rose', 'moss', 'navy'];
const PLAIN = ['brown', 'sand', 'moss', 'steel', 'charcoal'];

export const TRADES: readonly Trade[] = [
  {
    value: 'innkeeper',
    label: say('Aubergiste', 'Innkeeper'),
    dress: (isFeminine) => ({
      hat: one('none', 'none', isFeminine ? 'kerchief' : 'cap'),
      hatColor: one(...LIVELY),
      shirt: isFeminine ? one('corset', 'vest') : one('vest', 'tunic'),
      shirtColor: one(...LIVELY),
      bottom: skirtOr(isFeminine, 'straight', 'cargo'),
      bottomColor: one(...PLAIN),
      over: 'apron',
      overColor: one('default', 'default', 'white', 'sand'),
      main: one('mug', 'mug', 'mug', 'lantern'),
      second: one('none', 'none', 'mug', 'purse'),
      place: 'tavern',
    }),
  },
  {
    value: 'smith',
    label: say('Forgeron', 'Smith'),
    feminine: say('Forgeronne', 'Smith'),
    dress: () => ({
      hat: one('none', 'none', 'kerchief', 'skullcap'),
      hatColor: one('crimson', 'charcoal', 'brown'),
      shirt: one('vest', 'tunic'),
      shirtColor: one('charcoal', 'crimson', 'brown', 'steel'),
      bottom: one('cargo', 'riding', 'straight'),
      bottomColor: one('charcoal', 'brown', 'black'),
      over: 'apron',
      overColor: one('brown', 'brown', 'charcoal'),
      main: 'hammer',
      second: one('none', 'none', 'sword_one', 'dagger'),
      place: 'forge',
    }),
  },
  {
    value: 'merchant',
    label: say('Marchand', 'Merchant'),
    feminine: say('Marchande', 'Merchant'),
    dress: (isFeminine) => ({
      hat: one('feather', 'beret', 'cap', isFeminine ? 'kerchief' : 'straw'),
      hatColor: one(...LIVELY),
      gaze: one('none', 'none', 'monocle', 'clear'),
      shirt: one('coat', 'doublet', 'vest'),
      shirtColor: one(...LIVELY),
      bottom: skirtOr(isFeminine, 'puffy', 'straight'),
      bottomColor: one(...PLAIN),
      over: one('satchel', 'scarf', 'pendant', 'none'),
      overColor: one('default', 'default', 'teal', 'plum'),
      main: one('basket', 'purse', 'purse', 'scroll'),
      second: one('none', 'purse', 'potion', 'scroll'),
      secondColor: one('default', 'teal', 'crimson'),
      place: one('road', 'road', 'tavern'),
    }),
  },
  {
    value: 'scholar',
    label: say('Érudit', 'Scholar'),
    feminine: say('Érudite', 'Scholar'),
    dress: () => ({
      hat: one('none', 'none', 'beret', 'skullcap'),
      hatColor: one('plum', 'navy', 'crimson', 'charcoal'),
      gaze: one('clear', 'clear', 'monocle', 'none'),
      shirt: one('robe', 'cassock', 'coat'),
      shirtColor: one('plum', 'navy', 'brown', 'charcoal', 'teal'),
      bottom: 'straight',
      bottomColor: one('charcoal', 'brown'),
      over: one('none', 'scarf', 'satchel', 'pendant'),
      overColor: one('default', 'gold'),
      main: one('book', 'book', 'scroll'),
      mainColor: one('default', 'teal', 'navy', 'plum'),
      second: one('none', 'scroll', 'potion', 'lantern'),
      place: 'tower',
    }),
  },
  {
    value: 'farmer',
    label: say('Fermier', 'Farmer'),
    feminine: say('Fermière', 'Farmer'),
    dress: (isFeminine) => ({
      hat: one('straw', 'straw', isFeminine ? 'kerchief' : 'cap', 'none'),
      hatColor: one('sand', 'sand', 'gold', 'crimson'),
      shirt: one('tunic', 'vest', isFeminine ? 'corset' : 'tunic'),
      shirtColor: one('sand', 'moss', 'brown', 'crimson', 'ocean'),
      bottom: skirtOr(isFeminine, 'riding', 'cargo', 'shorts'),
      bottomColor: one('brown', 'moss', 'navy'),
      over: one('none', 'none', 'apron', 'scarf'),
      overColor: one('default', 'crimson', 'sand'),
      main: one('fork', 'fork', 'basket'),
      second: one('none', 'none', 'basket'),
      place: one('steppe', 'road'),
    }),
  },
  {
    value: 'bard',
    label: say('Barde', 'Bard'),
    dress: (isFeminine) => ({
      hat: one('feather', 'feather', 'beret', 'none'),
      hatColor: one(...LIVELY),
      shirt: one('doublet', 'cape', isFeminine ? 'corset' : 'vest'),
      shirtColor: one(...LIVELY),
      bottom: one('puffy', 'leggings', 'riding'),
      bottomColor: one(...LIVELY),
      over: one('none', 'none', 'scarf', 'bandolier'),
      overColor: one('default', 'gold', 'plum'),
      main: 'lute',
      mainColor: one('default', 'default', 'crimson', 'sand'),
      place: one('tavern', 'tavern', 'road'),
    }),
  },
  {
    value: 'priest',
    label: say('Prêtre', 'Priest'),
    feminine: say('Prêtresse', 'Priestess'),
    dress: () => ({
      hat: one('none', 'none', 'skullcap', 'hood', 'circlet'),
      hatColor: one('white', 'crimson', 'gold'),
      shirt: one('cassock', 'cassock', 'robe'),
      shirtColor: one('white', 'white', 'sand', 'charcoal', 'navy'),
      bottom: 'straight',
      bottomColor: one('sand', 'charcoal'),
      over: one('stole', 'stole', 'pendant'),
      overColor: one('default', 'default', 'plum', 'teal', 'gold'),
      main: one('book', 'staff', 'lantern', 'none'),
      mainColor: 'default',
      second: one('none', 'none', 'scroll'),
      place: one('road', 'tower'),
    }),
  },
  {
    value: 'guard',
    label: say('Garde', 'Guard'),
    dress: () => ({
      hat: one('helmet', 'helmet', 'none'),
      hatColor: one('steel', 'navy', 'crimson'),
      shirt: one('mail', 'tabard', 'gambeson', 'armor'),
      shirtColor: one('navy', 'crimson', 'teal', 'steel'),
      bottom: one('greaves', 'riding'),
      bottomColor: one('charcoal', 'brown'),
      main: one('sword_shield', 'sword_one', 'axe'),
      second: one('shield', 'shield', 'torch'),
      place: one('road', 'road', 'tower'),
    }),
  },
  {
    value: 'watch',
    label: say('Veilleur', 'Night watch'),
    feminine: say('Veilleuse', 'Night watch'),
    dress: () => ({
      hat: one('hood', 'helmet', 'cap'),
      hatColor: one('navy', 'charcoal', 'black'),
      shirt: one('coat', 'gambeson', 'cape'),
      shirtColor: one('navy', 'charcoal', 'black', 'brown'),
      bottom: one('riding', 'straight'),
      bottomColor: one('charcoal', 'black', 'brown'),
      over: one('scarf', 'none', 'bandolier'),
      overColor: one('default', 'gold', 'steel'),
      main: one('lantern', 'lantern', 'torch'),
      second: one('none', 'dagger', 'axe'),
      place: 'forest',
    }),
  },
  {
    value: 'noble',
    label: say('Noble', 'Noble'),
    dress: (isFeminine) => ({
      hat: one('circlet', 'feather', 'beret', 'none'),
      hatColor: one('gold', 'gold', 'plum', 'crimson'),
      gaze: one('none', 'none', 'none', 'monocle'),
      shirt: isFeminine ? one('corset', 'doublet') : one('doublet', 'coat', 'cape'),
      shirtColor: one('crimson', 'plum', 'navy', 'violet', 'teal'),
      bottom: skirtOr(isFeminine, 'puffy', 'leggings'),
      bottomColor: one('gold', 'plum', 'white', 'navy'),
      over: one('pendant', 'pendant', 'none', 'stole'),
      overColor: one('default', 'crimson', 'teal'),
      main: one('none', 'none', 'scroll', 'purse', 'dagger'),
      place: 'tower',
    }),
  },
  {
    value: 'hunter',
    label: say('Chasseur', 'Hunter'),
    feminine: say('Chasseuse', 'Huntress'),
    dress: () => ({
      hat: one('hood', 'feather', 'cap', 'none'),
      hatColor: one('moss', 'brown', 'teal'),
      gaze: one('none', 'none', 'none', 'patch'),
      shirt: one('coat', 'vest', 'tunic', 'cape'),
      shirtColor: one('moss', 'brown', 'teal', 'sand'),
      bottom: one('riding', 'leggings'),
      bottomColor: one('brown', 'moss', 'charcoal'),
      over: one('bandolier', 'satchel', 'none'),
      overColor: 'default',
      main: one('bow', 'bow', 'dagger'),
      second: one('none', 'torch'),
      place: 'forest',
    }),
  },
  {
    value: 'bandit',
    label: say('Bandit', 'Bandit'),
    feminine: say('Bandite', 'Bandit'),
    dress: () => ({
      hat: one('hood', 'hood', 'kerchief', 'none'),
      hatColor: one('black', 'charcoal', 'crimson'),
      gaze: one('mask', 'mask', 'patch', 'none'),
      shirt: one('cape', 'vest', 'gambeson', 'tunic'),
      shirtColor: one('black', 'charcoal', 'brown', 'crimson'),
      bottom: one('leggings', 'riding', 'cargo'),
      bottomColor: one('black', 'charcoal', 'brown'),
      over: one('bandolier', 'bandolier', 'scarf', 'none'),
      overColor: 'default',
      main: one('dagger', 'sword_one', 'axe'),
      second: one('dagger', 'purse', 'none'),
      place: one('forest', 'road'),
    }),
  },
];

const FIELDS = {
  hat: 'avatar_hat_style',
  hatColor: 'avatar_hat_color',
  gaze: 'avatar_glasses',
  shirt: 'avatar_shirt_style',
  shirtColor: 'avatar_shirt_color',
  bottom: 'avatar_trousers_style',
  bottomColor: 'avatar_trousers_color',
  over: 'avatar_over',
  overColor: 'avatar_over_color',
  main: 'avatar_weapon',
  mainColor: 'avatar_weapon_color',
  second: 'avatar_second_item',
  secondColor: 'avatar_second_item_color',
  place: 'avatar_scene',
} as const satisfies Record<keyof Outfit, string>;
/** What makes a uniform. The rest is up to each of them. */
const UNIFORM = ['avatar_hat_style', 'avatar_hat_color', 'avatar_shirt_style', 'avatar_shirt_color', 'avatar_trousers_color', 'avatar_over', 'avatar_over_color', 'avatar_weapon', 'avatar_weapon_color', 'avatar_scene', 'niveau'];

export const tradeOf = (value: unknown) => TRADES.find((trade) => trade.value === value);

export type Person = Readonly<Record<string, string>>;
export interface Guest {
  /** The code of their trade. Who comes from a sheet has a class instead. */
  trade: string | null;
  fields: Person;
}

/** What goes without saying is not written. */
const tidied = (fields: Person): Person => Object.fromEntries(Object.entries(fields).filter(([field, value]) => {
  if (['avatar_over_color', 'avatar_weapon_color', 'avatar_second_item_color'].includes(field)) return value !== 'default';
  if (field === 'avatar_second_item') return value !== 'none' && !holdsBoth(fields.avatar_weapon ?? '');
  return !(field === 'avatar_over' && value === 'none');
}));

/** Whether these are the usual words for it, in one language or the other. */
const says = ({ label, feminine }: Pick<Answer, 'label' | 'feminine'>, words = '') => [label, feminine].some((name) => name && Object.values(name).includes(words));

/** The trade and the species in words, as a sheet says them. They follow the gender. Words of somebody's own are kept, such as « Elfe des bois ». */
export function introduced({ trade, fields }: Guest, language: Language): Guest {
  const isFeminine = fields.avatar_gender === 'female';
  const known = tradeOf(trade);
  const isUsual = !fields.espece || RACES.some((race) => says(race, fields.espece));
  return {
    trade,
    fields: { ...fields, ...(known ? { classe: nameIn(language, known, isFeminine) } : {}), ...(isUsual ? { espece: nameIn(language, raceOf(fields), isFeminine) } : {}) },
  };
}

/** Some species are met more often than others. */
const MET: readonly FaceShape[] = ['human', 'human', 'human', 'elf', 'dwarf', 'dwarf', 'halfling', 'halfling', 'gnome', 'orc', 'tiefling', 'dragonborn'];

interface Wanted {
  /** Any of them, when it is not told. */
  trade?: string | null;
  race?: string | null;
  isFeminine?: boolean;
  language: Language;
}

export function drawGuest({
  trade, race, isFeminine = maybe(0.5), language,
}: Wanted): Guest {
  const known = tradeOf(trade) ?? one(...TRADES);
  const clothes = Object.fromEntries(Object.entries(known.dress(isFeminine)).map(([name, value]) => [FIELDS[name as keyof Outfit], value]));
  const shape = RACES.find(({ value }) => value === race)?.value ?? one(...MET);
  return introduced({ trade: known.value, fields: tidied({ niveau: '1', ...body(shape, isFeminine), ...clothes }) }, language);
}

export const GROUP = 8;

/** Eight people at once. When no trade is asked for, each has their own. */
export function drawGroup({ trade, race, language }: Omit<Wanted, 'isFeminine'>): Guest[] {
  const trades = TRADES.map(({ value }) => ({ value, turn: Math.random() })).sort((first, other) => first.turn - other.turn);
  return Array.from({ length: GROUP }, (_, seat) => drawGuest({ trade: tradeOf(trade)?.value ?? trades[seat].value, race, language }));
}

/** Others of the same kind, for a patrol or a family: the same species and the same clothes, and faces of their own. */
export function drawAlike(guest: Guest, count: number, language: Language): Guest[] {
  const race = raceOf(guest.fields).value;
  const uniform = Object.fromEntries(Object.entries(guest.fields).filter(([field]) => UNIFORM.includes(field)));
  return Array.from({ length: count }, () => {
    const other = drawGuest({ trade: guest.trade, race, language });
    // Without a trade, nothing tells what else they would wear.
    const own = Object.entries(other.fields).filter(([field]) => !UNIFORM.includes(field) && (guest.trade || !/^avatar_(glasses|second_item|trousers)/.test(field)));
    const kept = guest.trade ? {} : { classe: guest.fields.classe, avatar_trousers_style: guest.fields.avatar_trousers_style };
    return introduced({ trade: guest.trade, fields: tidied(Object.fromEntries(Object.entries({ ...Object.fromEntries(own), ...uniform, ...kept }).filter(([, value]) => value))) }, language);
  });
}

/** Somebody who comes from a sheet: what it left to their species or to their class is told once and for all. */
export function settledGuest(fields: Fields, language: Language): Guest {
  const texts = Object.fromEntries(Object.entries(fields).map(([field, value]) => [field, textOf(value)]).filter(([, text]) => text));
  const usual = usualOf(fields);
  const told = (field: string, otherwise: string) => (texts[field] && texts[field] !== 'default' ? texts[field] : otherwise);
  const settled: Person = {
    ...texts,
    niveau: texts.niveau ?? '1',
    avatar_gender: texts.avatar_gender === 'female' ? 'female' : 'male',
    avatar_race: raceOf(fields).value,
    avatar_hair_style: told('avatar_hair_style', usual.hairStyle),
    avatar_beard_style: told('avatar_beard_style', usual.beardStyle),
    avatar_scene: sceneFor(fields),
  };
  return introduced({ trade: TRADES.find((trade) => says(trade, texts.classe))?.value ?? null, fields: settled }, language);
}

/** A chat adds its own marks around what is sent: only the sheet counts. */
const withoutWrapping = (text: string) => text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);

/** Somebody from what was copied in an application, or from the file of a sheet. Null when there is nobody in it. */
export function readGuest(text: string, language: Language): Guest | null {
  try {
    const fields = readPortrait(JSON.parse(withoutWrapping(text)));
    return fields && settledGuest(fields, language);
  } catch { return null; }
}
