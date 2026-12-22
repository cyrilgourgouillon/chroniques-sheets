import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import { t } from '@/shared/i18n';
import { AvatarHat, AvatarTop, AvatarTrousers } from './AvatarClothing';
import AvatarFace from './AvatarFace';
import { CLOTHING_COLORS, clothingColorKey } from './avatarColors';

const RACES = [
  {
    value: 'human', label: 'Humain', labelKey: 'human' as const, skin: '#e9b58b', hair: '#533629',
  },
  {
    value: 'elf', label: 'Elfe', labelKey: 'elf' as const, skin: '#f1c5a0', hair: '#355f49',
  },
  {
    value: 'dwarf', label: 'Nain', labelKey: 'dwarf' as const, skin: '#d69b72', hair: '#74472f',
  },
  {
    value: 'halfling', label: 'Halfelin', labelKey: 'halfling' as const, skin: '#efbf94', hair: '#70442d',
  },
  {
    value: 'gnome', label: 'Gnome', labelKey: 'gnome' as const, skin: '#e7af88', hair: '#a95038',
  },
  {
    value: 'orc', label: 'Orc', labelKey: 'orc' as const, skin: '#7fa65d', hair: '#344b31',
  },
  {
    value: 'tiefling', label: 'Tieffelin', labelKey: 'tiefling' as const, skin: '#cb7772', hair: '#4a2949',
  },
] as const;

export const AVATAR_RACES = RACES.map(({ value, label, labelKey }) => ({ value, label, labelKey }));

export const AVATAR_HAIR_COLORS = [
  { value: 'default', labelKey: 'modelHairColor', color: undefined },
  { value: 'black', labelKey: 'black', color: '#28232b' },
  { value: 'brown', labelKey: 'brown', color: '#684332' },
  { value: 'blond', labelKey: 'blondHair', color: '#d6b15e' },
  { value: 'copper', labelKey: 'copperHair', color: '#ac5134' },
  { value: 'silver', labelKey: 'silverHair', color: '#a7a8b4' },
  { value: 'white', labelKey: 'white', color: '#e9dfd3' },
  { value: 'teal', labelKey: 'emerald', color: '#39795e' },
  { value: 'plum', labelKey: 'amethyst', color: '#79578f' },
  { value: 'chestnut', labelKey: 'chestnut', color: '#935b38' },
  { value: 'ash', labelKey: 'ashBlond', color: '#aa967c' },
  { value: 'burgundy', labelKey: 'burgundy', color: '#752d46' },
  { value: 'pink', labelKey: 'rose', color: '#ce769c' },
  { value: 'blue', labelKey: 'azure', color: '#417bac' },
  { value: 'ice', labelKey: 'iceBlue', color: '#8bcad4' },
  { value: 'moss', labelKey: 'moss', color: '#637943' },
  { value: 'lavender', labelKey: 'lavender', color: '#ae92ce' },
] as const;

export function avatarHairColorFor(value: unknown) {
  return AVATAR_HAIR_COLORS.find((option) => option.value === value) ?? AVATAR_HAIR_COLORS[0];
}

/** Species names (lower case, without accents) → sprite. */
const RACE_ALIASES: Record<string, string> = {
  'half-elf': 'elf',
  'half-elfe': 'elf',
  'half-orc': 'orc',
  halfelin: 'halfling',
  'demi-elfe': 'elf',
  'demi-elf': 'elf',
  'demi-orc': 'orc',
  halfling: 'halfling',
  tieffelin: 'tiefling',
  nain: 'dwarf',
  elfe: 'elf',
  gnome: 'gnome',
  humain: 'human',
  human: 'human',
  elf: 'elf',
  dwarf: 'dwarf',
  orc: 'orc',
  tiefling: 'tiefling',
  // Species without a sprite of their own, mapped to the closest silhouette:
  // aasimar look human (their celestial glow has no pixel equivalent);
  aasimar: 'human',
  // dragonborn get the tiefling's horns and coloured skin, the nearest to a draconic head;
  drakeide: 'tiefling',
  dragonborn: 'tiefling',
  // goliaths are bald, heavy-set humans in silhouette — tusks or a beard would be wrong.
  goliath: 'human',
};

const isRace = (value: unknown) => RACES.some((race) => race.value === value);

const speciesKey = (species: unknown) => String(species ?? '')
  .trim()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLocaleLowerCase('fr')
  .replace(/^demi[- ]/, 'demi-');

export function avatarRaceSelection(value: unknown) {
  if (value === 'half-elf') return 'elf';
  if (value === 'half-orc') return 'orc';
  return RACES.find((race) => race.value === value)?.value ?? 'auto';
}

export function avatarRaceFor(data: SheetData) {
  const selection = avatarRaceSelection(data.avatar_race);
  if (selection !== 'auto') return selection;
  const speciesRace = RACE_ALIASES[speciesKey(data.espece)];
  return isRace(speciesRace) ? speciesRace : 'human';
}

/** A tiny, deliberately blocky portrait built from crisp SVG pixels. */
export default function PixelAvatar({ data, className = '' }: { data: SheetData; className?: string }) {
  const race = RACES.find(({ value }) => value === avatarRaceFor(data)) || RACES[0];
  const top = CLOTHING_COLORS[clothingColorKey(data.avatar_shirt_color, 'teal')].color;
  const legs = CLOTHING_COLORS[clothingColorKey(data.avatar_trousers_color, 'plum')].trousers;
  const hair = avatarHairColorFor(data.avatar_hair_color).color ?? race.hair;
  const topStyle = fieldText(data.avatar_shirt_style) || 'tunic';
  const trouserStyle = fieldText(data.avatar_trousers_style) || 'straight';
  const gender = fieldText(data.avatar_gender) || 'male';
  const weapon = fieldText(data.avatar_weapon) || 'none';
  const hatStyle = fieldText(data.avatar_hat_style) || 'none';
  const hat = CLOTHING_COLORS[clothingColorKey(data.avatar_hat_color, 'gold')].color;

  return (
    <svg
      className={`pixel-avatar ${className}`.trim()}
      viewBox="0 0 48 56"
      role="img"
      aria-label={t('avatarDescription', { race: t(race.labelKey) })}
      shapeRendering="crispEdges"
    >
      <rect x="2" y="2" width="44" height="52" rx="8" fill="var(--avatar-back, #f0dfbd)" />
      <rect x="5" y="5" width="38" height="46" rx="5" fill="var(--avatar-back-inner, #f8edda)" />

      <AvatarFace feature={race.value} skin={race.skin} hair={hair} gender={gender} />
      <AvatarHat style={hatStyle} color={hat} />

      <AvatarTrousers style={trouserStyle} color={legs} skin={race.skin} />
      <AvatarTop style={topStyle} color={top} skin={race.skin} />

      {weapon === 'axe' && (
      <g aria-hidden="true">
        <rect x="8" y="29" width="2" height="15" fill="#78513a" />
        <rect x="4" y="27" width="7" height="6" fill="#aeb8b9" />
        <rect x="3" y="28" width="2" height="4" fill="#d7dedd" />
        <rect x="5" y="29" width="5" height="2" fill="#d7dedd" />
      </g>
      )}
      {weapon === 'sword_one' && (
      <g aria-hidden="true">
        <rect x="39" y="23" width="2" height="15" fill="#cbd5d9" />
        <rect x="38" y="20" width="4" height="4" fill="#e4ebeb" />
        <rect x="36" y="37" width="8" height="2" fill="#d09a3d" />
        <rect x="39" y="39" width="2" height="5" fill="#78513a" />
      </g>
      )}
      {weapon === 'sword_two' && (
      <g aria-hidden="true">
        <rect x="39" y="12" width="2" height="25" fill="#cbd5d9" />
        <rect x="38" y="9" width="4" height="4" fill="#e4ebeb" />
        <rect x="35" y="36" width="10" height="2" fill="#d09a3d" />
        <rect x="39" y="38" width="2" height="7" fill="#78513a" />
      </g>
      )}
      {weapon === 'sword_shield' && (
      <g aria-hidden="true">
        <rect x="4" y="31" width="9" height="11" fill="#d09a3d" />
        <rect x="6" y="33" width="5" height="7" fill={top} />
        <rect x="8" y="34" width="1" height="5" fill="#f2dba9" />
        <rect x="39" y="23" width="2" height="15" fill="#cbd5d9" />
        <rect x="38" y="20" width="4" height="4" fill="#e4ebeb" />
        <rect x="36" y="37" width="8" height="2" fill="#d09a3d" />
        <rect x="39" y="39" width="2" height="5" fill="#78513a" />
      </g>
      )}
      {weapon === 'bow' && (
      <g aria-hidden="true">
        <rect x="7" y="24" width="2" height="3" fill="#78513a" />
        <rect x="5" y="27" width="2" height="4" fill="#78513a" />
        <rect x="4" y="31" width="2" height="9" fill="#78513a" />
        <rect x="5" y="40" width="2" height="4" fill="#78513a" />
        <rect x="7" y="44" width="2" height="3" fill="#78513a" />
        <rect x="9" y="27" width="1" height="17" fill="#e9e0ca" />
        <rect x="8" y="34" width="25" height="1" fill="#78513a" />
        <rect x="32" y="32" width="3" height="5" fill="#cbd5d9" />
      </g>
      )}
      {weapon === 'boxing' && (
      <g aria-hidden="true">
        <rect x="5" y="35" width="8" height="6" rx="2" fill="#b84f48" />
        <rect x="6" y="33" width="5" height="4" fill="#ca6258" />
        <rect x="35" y="35" width="8" height="6" rx="2" fill="#b84f48" />
        <rect x="37" y="33" width="5" height="4" fill="#ca6258" />
        <rect x="6" y="39" width="6" height="1" fill="#f2dba9" />
        <rect x="36" y="39" width="6" height="1" fill="#f2dba9" />
      </g>
      )}
    </svg>
  );
}
