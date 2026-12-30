import { say, type Answer } from './names';
import type { FaceShape, Glasses } from './pixels/face';
import { holdsBoth } from './pixels/held';
import type { Mood } from './pixels/mood';
import type { SceneName } from './pixels/scenes';

/** Each answer of the workshop: its code in a sheet, which never changes, and its name. */
export const RACES: readonly (Answer<FaceShape> & { skin: string; hair: string })[] = [
  {
    value: 'human', label: say('Humain', 'Human'), feminine: say('Humaine', 'Human'), skin: '#e9b58b', hair: '#533629',
  },
  {
    value: 'elf', label: say('Elfe', 'Elf'), skin: '#f1c5a0', hair: '#355f49',
  },
  {
    value: 'dwarf', label: say('Nain', 'Dwarf'), feminine: say('Naine', 'Dwarf'), skin: '#d69b72', hair: '#74472f',
  },
  {
    value: 'halfling', label: say('Halfelin', 'Halfling'), feminine: say('Halfeline', 'Halfling'), skin: '#efbf94', hair: '#70442d',
  },
  {
    value: 'gnome', label: say('Gnome', 'Gnome'), skin: '#e7af88', hair: '#a95038',
  },
  {
    value: 'orc', label: say('Orc', 'Orc'), feminine: say('Orque', 'Orc'), skin: '#7fa65d', hair: '#344b31',
  },
  {
    value: 'tiefling', label: say('Tieffelin', 'Tiefling'), feminine: say('Tieffeline', 'Tiefling'), skin: '#cb7772', hair: '#4a2949',
  },
  {
    value: 'dragonborn', label: say('Drakéide', 'Dragonborn'), skin: '#c0763c', hair: '#7a3f2a',
  },
];

export const MOODS: readonly Answer<Mood>[] = [
  { value: 'smile', label: say('Souriant', 'Smiling'), feminine: say('Souriante', 'Smiling') },
  { value: 'neutral', label: say('Neutre', 'Neutral') },
  { value: 'sulk', label: say('Tire la tronche', 'Sulking') },
];

export const GENDERS: readonly Answer<'female' | 'male'>[] = [
  { value: 'female', label: say('Féminin', 'Feminine') },
  { value: 'male', label: say('Masculin', 'Masculine') },
];

export const HAIRSTYLES: readonly Answer[] = [
  { value: 'short', label: say('Courts', 'Short') },
  { value: 'long', label: say('Longs', 'Long') },
  { value: 'curly', label: say('Bouclés', 'Curly') },
  { value: 'braids', label: say('Tresses', 'Braids') },
  { value: 'bun', label: say('Chignon', 'Bun') },
  { value: 'ponytail', label: say('Queue-de-cheval', 'Ponytail') },
  { value: 'mohawk', label: say('Crête', 'Mohawk') },
  { value: 'shaved', label: say('Crâne rasé', 'Shaved') },
];

export const BEARDS: readonly Answer[] = [
  { value: 'none', label: say('Sans barbe', 'No beard') },
  { value: 'stubble', label: say('De trois jours', 'Stubble') },
  { value: 'mustache', label: say('Moustache', 'Mustache') },
  { value: 'goatee', label: say('Bouc', 'Goatee') },
  { value: 'short', label: say('Courte', 'Short') },
  { value: 'full', label: say('Fournie', 'Full') },
  { value: 'long', label: say('Longue', 'Long') },
  { value: 'braided', label: say('Tressée', 'Braided') },
];

export const TOPS: readonly Answer[] = [
  { value: 'tunic', label: say('Tunique', 'Tunic') },
  { value: 'doublet', label: say('Pourpoint', 'Doublet') },
  { value: 'vest', label: say('Gilet', 'Vest') },
  { value: 'corset', label: say('Corsage', 'Bodice') },
  { value: 'coat', label: say('Manteau', 'Coat') },
  { value: 'cape', label: say('Cape', 'Cape') },
  { value: 'robe', label: say('Robe', 'Robe') },
  { value: 'cassock', label: say('Soutane', 'Cassock') },
  { value: 'tabard', label: say('Tabard', 'Tabard') },
  { value: 'gambeson', label: say('Gambison', 'Gambeson') },
  { value: 'mail', label: say('Cotte de mailles', 'Chain mail') },
  { value: 'armor', label: say('Armure', 'Armor') },
];

export const OVERS: readonly Answer[] = [
  { value: 'none', label: say('Rien', 'Nothing') },
  { value: 'apron', label: say('Tablier', 'Apron') },
  { value: 'scarf', label: say('Écharpe', 'Scarf') },
  { value: 'stole', label: say('Étole', 'Stole') },
  { value: 'pendant', label: say('Pendentif', 'Pendant') },
  { value: 'bandolier', label: say('Baudrier', 'Bandolier') },
  { value: 'satchel', label: say('Besace', 'Satchel') },
];

export const BOTTOMS: readonly Answer[] = [
  { value: 'straight', label: say('Droites', 'Straight') },
  { value: 'puffy', label: say('Bouffantes', 'Puffy') },
  { value: 'leggings', label: say('Ajustées', 'Fitted') },
  { value: 'shorts', label: say('Courtes', 'Short') },
  { value: 'cargo', label: say('Cargo', 'Cargo') },
  { value: 'riding', label: say('Bottes hautes', 'Tall boots') },
  { value: 'greaves', label: say('Jambières', 'Greaves') },
  { value: 'skirt', label: say('Jupe', 'Skirt') },
  { value: 'longskirt', label: say('Jupe longue', 'Long skirt') },
  { value: 'kilt', label: say('Kilt', 'Kilt') },
];

export const HATS: readonly Answer[] = [
  { value: 'none', label: say('Tête nue', 'Bareheaded') },
  { value: 'cap', label: say('Bonnet', 'Cap') },
  { value: 'beret', label: say('Béret', 'Beret') },
  { value: 'straw', label: say('Chapeau de paille', 'Straw hat') },
  { value: 'feather', label: say('Chapeau à plume', 'Feathered hat') },
  { value: 'kerchief', label: say('Fichu', 'Kerchief') },
  { value: 'skullcap', label: say('Calotte', 'Skullcap') },
  { value: 'hood', label: say('Capuche', 'Hood') },
  { value: 'wizard', label: say('Chapeau de mage', 'Wizard hat') },
  { value: 'helmet', label: say('Casque', 'Helmet') },
  { value: 'circlet', label: say('Diadème', 'Circlet') },
  { value: 'crown', label: say('Couronne', 'Crown') },
];

export const GAZES: readonly Answer<Glasses>[] = [
  { value: 'none', label: say('Rien', 'Nothing') },
  { value: 'clear', label: say('Lunettes de vue', 'Eyeglasses') },
  { value: 'sun', label: say('Lunettes de soleil', 'Sunglasses') },
  { value: 'monocle', label: say('Monocle', 'Monocle') },
  { value: 'patch', label: say('Cache-œil', 'Eyepatch') },
  { value: 'mask', label: say('Foulard', 'Mask') },
];

export const OBJECTS: readonly Answer[] = [
  { value: 'none', label: say('Rien', 'Nothing') },
  { value: 'sword_one', label: say('Épée à une main', 'One-handed sword') },
  { value: 'sword_two', label: say('Épée à deux mains', 'Two-handed sword') },
  { value: 'sword_shield', label: say('Épée et bouclier', 'Sword and shield') },
  { value: 'dagger', label: say('Dague', 'Dagger') },
  { value: 'axe', label: say('Hache', 'Axe') },
  { value: 'bow', label: say('Arc', 'Bow') },
  { value: 'shield', label: say('Bouclier', 'Shield') },
  { value: 'staff', label: say('Bâton de mage', 'Wizard’s staff') },
  { value: 'boxing', label: say('Boxe (gants)', 'Boxing gloves') },
  { value: 'hammer', label: say('Marteau', 'Hammer') },
  { value: 'fork', label: say('Fourche', 'Pitchfork') },
  { value: 'torch', label: say('Torche', 'Torch') },
  { value: 'lantern', label: say('Lanterne', 'Lantern') },
  { value: 'mug', label: say('Chope', 'Mug') },
  { value: 'basket', label: say('Panier', 'Basket') },
  { value: 'book', label: say('Livre', 'Book') },
  { value: 'scroll', label: say('Parchemin', 'Scroll') },
  { value: 'potion', label: say('Potion', 'Potion') },
  { value: 'purse', label: say('Bourse', 'Purse') },
  { value: 'lute', label: say('Luth', 'Lute') },
];
/** The other hand takes what one hand can hold. */
export const SECOND_OBJECTS = OBJECTS.filter(({ value }) => !holdsBoth(value));

export const PLACES: readonly Answer<SceneName>[] = [
  { value: 'tower', label: say('Tour de mage', 'Wizard’s tower') },
  { value: 'forest', label: say('Forêt, la nuit', 'Forest at night') },
  { value: 'forge', label: say('Forge naine', 'Dwarven forge') },
  { value: 'tavern', label: say('Taverne', 'Tavern') },
  { value: 'steppe', label: say('Steppe au couchant', 'Steppe at dusk') },
  { value: 'road', label: say('Route de campagne', 'Country road') },
];

/** The first level of each metal. */
export const FRAMES: readonly Answer[] = [
  { value: '1', label: say('Bronze', 'Bronze') },
  { value: '5', label: say('Argent', 'Silver') },
  { value: '11', label: say('Or', 'Gold') },
  { value: '17', label: say('Violet', 'Violet') },
];
