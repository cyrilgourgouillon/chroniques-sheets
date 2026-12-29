import {
  useMemo, useRef, useState, type ReactNode,
} from 'react';
import { t, type TranslationKey } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import { CLOTHING_COLOR_OPTIONS, clothingColorKey } from './avatarColors';
import {
  AVATAR_GLASSES, AVATAR_HAIR_COLORS, AVATAR_RACES, AVATAR_SKIN_COLORS, avatarHairColorFor, avatarRaceName, avatarRaceSelection, avatarSceneFor, avatarSkinColorFor, modelColors,
} from './avatarLook';
import PixelAvatar from './PixelAvatar';
import { BEARD_NAMES, type BeardName } from './pixels/beard';
import { HAIRSTYLE_NAMES, type HairstyleName } from './pixels/hair';
import { SCENE_NAMES, type SceneName } from './pixels/scenes';

const SHIRT_STYLES = [
  { value: 'tunic', labelKey: 'tunic' },
  { value: 'doublet', labelKey: 'doublet' },
  { value: 'robe', labelKey: 'robe' },
  { value: 'armor', labelKey: 'armorStyle' },
  { value: 'cape', labelKey: 'cape' },
  { value: 'tabard', labelKey: 'tabard' },
  { value: 'coat', labelKey: 'avatarCoat' },
  { value: 'vest', labelKey: 'avatarVest' },
  { value: 'mail', labelKey: 'avatarMail' },
] as const;

const TROUSER_STYLES = [
  { value: 'straight', labelKey: 'straight' },
  { value: 'puffy', labelKey: 'puffy' },
  { value: 'leggings', labelKey: 'fitted' },
  { value: 'shorts', labelKey: 'short' },
  { value: 'greaves', labelKey: 'greaves' },
  { value: 'cargo', labelKey: 'cargo' },
  { value: 'skirt', labelKey: 'avatarSkirt' },
  { value: 'kilt', labelKey: 'avatarKilt' },
  { value: 'riding', labelKey: 'avatarRidingBoots' },
] as const;

const WEAPONS = [
  { value: 'none', labelKey: 'none' },
  { value: 'axe', labelKey: 'axe' },
  { value: 'sword_one', labelKey: 'oneHandedSword' },
  { value: 'sword_two', labelKey: 'twoHandedSword' },
  { value: 'bow', labelKey: 'bow' },
  { value: 'sword_shield', labelKey: 'swordAndShield' },
  { value: 'boxing', labelKey: 'boxingGloves' },
  { value: 'staff', labelKey: 'mageStaff' },
] as const;

const GENDERS = [
  { value: 'male', labelKey: 'masculine' },
  { value: 'female', labelKey: 'feminine' },
] as const;

const HAT_STYLES = [
  { value: 'none', labelKey: 'noHat' },
  { value: 'cap', labelKey: 'cap' },
  { value: 'hood', labelKey: 'hood' },
  { value: 'wizard', labelKey: 'wizardHat' },
  { value: 'crown', labelKey: 'crown' },
  { value: 'beret', labelKey: 'avatarBeret' },
  { value: 'helmet', labelKey: 'avatarHelmet' },
  { value: 'circlet', labelKey: 'avatarCirclet' },
] as const;

const HAIRSTYLE_LABELS: Record<HairstyleName, TranslationKey> = {
  short: 'hairShort', long: 'hairLong', curly: 'hairCurly', braids: 'hairBraids', bun: 'hairBun', ponytail: 'hairPonytail', mohawk: 'hairMohawk', shaved: 'hairShaved',
};

const HAIRSTYLES = [
  { value: 'default', labelKey: 'modelHairColor' as const },
  ...HAIRSTYLE_NAMES.map((value) => ({ value, labelKey: HAIRSTYLE_LABELS[value] })),
];

const BEARD_LABELS: Record<BeardName, TranslationKey> = {
  none: 'beardNone', stubble: 'beardStubble', mustache: 'beardMustache', goatee: 'beardGoatee', short: 'beardShort', full: 'beardFull', long: 'beardLong', braided: 'beardBraided',
};

const BEARDS = [
  { value: 'default', labelKey: 'modelHairColor' as const },
  ...BEARD_NAMES.map((value) => ({ value, labelKey: BEARD_LABELS[value] })),
];

const SCENE_LABELS: Record<SceneName, TranslationKey> = {
  tower: 'sceneTower', forest: 'sceneForest', forge: 'sceneForge', tavern: 'sceneTavern', steppe: 'sceneSteppe', road: 'sceneRoad',
};

const SECTIONS = [
  { id: 'portrait', label: 'avatarPortrait' },
  { id: 'outfit', label: 'avatarOutfit' },
  { id: 'accessories', label: 'avatarAccessories' },
  { id: 'scene', label: 'avatarScene' },
] as const;

const SCENES = [
  { value: 'auto', labelKey: 'avatarSceneAuto' as const },
  ...SCENE_NAMES.map((value) => ({ value, labelKey: SCENE_LABELS[value] })),
];

interface ChoiceProps {
  label: string;
  field: string;
  selected: string;
  onChange: (field: string, value: string) => void;
}

interface StyleChoiceProps extends ChoiceProps {
  options: readonly { value: string; labelKey: TranslationKey }[];
}

function StyleChoices({
  label, field, options, selected, onChange,
}: StyleChoiceProps) {
  const value = options.some((option) => option.value === selected) ? selected : options[0].value;

  return (
    <label className="avatar-select-field">
      <span>{label}</span>
      <select
        className="ef avatar-style-select"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(field, event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
        ))}
      </select>
    </label>
  );
}

interface ColorChoiceProps extends ChoiceProps {
  options?: readonly { value: string; labelKey: TranslationKey; color?: string }[];
  /** The colour that comes with the model, for the option without one of its own. */
  modelColor?: string;
}

function ColorChoices({
  label, field, selected, onChange, options = CLOTHING_COLOR_OPTIONS, modelColor,
}: ColorChoiceProps) {
  const selection = options.find((option) => option.value === selected);

  return (
    <fieldset className="avatar-color-group">
      <legend>{label}</legend>
      <span className="avatar-color-name">{selection && t(selection.labelKey)}</span>
      <div className="avatar-color-options">
        {options.map((color) => (
          <button
            key={color.value}
            type="button"
            className="avatar-color-button"
            data-model={color.color ? undefined : true}
            style={{ '--swatch': color.color ?? modelColor } as React.CSSProperties}
            aria-label={t(color.labelKey)}
            aria-pressed={selected === color.value}
            title={t(color.labelKey)}
            onClick={() => onChange(field, color.value)}
          />
        ))}
      </div>
    </fieldset>
  );
}

const LASTING_FIELDS = ['classe', 'espece', 'niveau'];

/** The character is shown with each choice: it is easier to pick than a name. */
function PortraitChoices({
  label, field, options, selected, onChange, bust = false,
}: StyleChoiceProps & { bust?: boolean }) {
  const { data } = useSheet();
  const portraits = useMemo(() => {
    // Who they are, not how they are doing: wounds would hide the choice.
    const character = Object.fromEntries(Object.entries(data).filter(([name]) => name.startsWith('avatar_') || LASTING_FIELDS.includes(name)));
    return options.map((option) => ({ ...option, sheet: { ...character, [field]: option.value } }));
  }, [data, field, options]);
  const value = options.some((option) => option.value === selected) ? selected : options[0].value;
  return (
    <fieldset className="avatar-portraits">
      <legend>{label}</legend>
      <div>
        {portraits.map((option) => (
          <label key={option.value} data-usual={option.value === 'auto' || undefined}>
            <input type="radio" name={field} checked={value === option.value} onChange={() => onChange(field, option.value)} />
            <span aria-hidden="true"><PixelAvatar data={option.sheet} bust={bust} /></span>
            <b>
              {t(option.labelKey)}
              {option.value === 'auto' && <small>{t(SCENE_LABELS[avatarSceneFor(option.sheet)])}</small>}
            </b>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function AvatarEditor({ share }: { share: ReactNode }) {
  const { data, update } = useSheet();
  const [section, setSection] = useState<(typeof SECTIONS)[number]['id']>('portrait');
  const workshop = useRef<HTMLElement>(null);
  /** Another section starts from its top, even if the one before was read further down. */
  const openSection = (id: typeof section) => {
    setSection(id);
    const { current } = workshop;
    const edge = current?.parentElement?.getBoundingClientRect().top;
    if (current && edge !== undefined && current.getBoundingClientRect().top < edge) current.scrollIntoView({ block: 'start' });
  };
  const race = avatarRaceName(data);
  /** Scales do not grow hair: only a beard has a colour of its own. */
  const scaly = race === 'dragonborn';
  const beard = fieldText(data.avatar_beard_style);
  const bearded = BEARD_NAMES.some((name) => name === beard && name !== 'none');
  const model = modelColors(data);
  const hatStyle = HAT_STYLES.find(({ value }) => value === data.avatar_hat_style)?.value ?? 'none';

  return (
    <section ref={workshop} className="avatar-workshop" aria-label={t('avatarWorkshop')}>
      <div className="avatar-workshop-toolbar">
        <div className="avatar-workshop-heading">
          <PixelAvatar data={data} />
          <div>
            <h3>{t('avatarWorkshop')}</h3>
            <p>{t(race)}</p>
            {share}
          </div>
        </div>

        <div className="avatar-section-controls" role="group" aria-label={t('avatarWorkshop')}>
          {SECTIONS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={section === id} onClick={() => openSection(id)}>
              {t(label)}
            </button>
          ))}
        </div>
      </div>

      {section === 'portrait' && (
        <div className="avatar-identity-controls">
          <StyleChoices
            label={t('spriteAncestry')}
            field="avatar_race"
            options={[{ value: 'auto', labelKey: 'avatarSpeciesDefault' }, ...AVATAR_RACES]}
            selected={avatarRaceSelection(data.avatar_race)}
            onChange={update}
          />
          <fieldset className="avatar-gender-group">
            <legend>{t('gender')}</legend>
            <div>
              {GENDERS.map(({ value, labelKey }) => (
                <button
                  key={value}
                  type="button"
                  className="avatar-style-button"
                  aria-pressed={(data.avatar_gender === 'female' ? 'female' : 'male') === value}
                  onClick={() => update('avatar_gender', value)}
                >
                  {t(labelKey)}
                </button>
              ))}
            </div>
          </fieldset>
          <ColorChoices label={t('skinColor')} field="avatar_skin_color" options={AVATAR_SKIN_COLORS} modelColor={model.skin} selected={avatarSkinColorFor(data.avatar_skin_color).value} onChange={update} />
          {(!scaly || bearded) && (
            <ColorChoices label={t(scaly ? 'beardColor' : 'hairColor')} field="avatar_hair_color" options={AVATAR_HAIR_COLORS} modelColor={model.hair} selected={avatarHairColorFor(data.avatar_hair_color).value} onChange={update} />
          )}
          {!scaly && <PortraitChoices label={t('hairStyle')} field="avatar_hair_style" options={HAIRSTYLES} selected={fieldText(data.avatar_hair_style)} onChange={update} bust />}
          {/* The longest ones reach the belt. */}
          <PortraitChoices label={t('beard')} field="avatar_beard_style" options={BEARDS} selected={beard} onChange={update} />
        </div>
      )}

      {section === 'outfit' && (
        <div className="avatar-outfit-grid">
          <div className="avatar-outfit-card">
            <StyleChoices label={t('top')} field="avatar_shirt_style" options={SHIRT_STYLES} selected={fieldText(data.avatar_shirt_style) || 'tunic'} onChange={update} />
            <ColorChoices label={t('topColor')} field="avatar_shirt_color" selected={clothingColorKey(data.avatar_shirt_color, 'teal')} onChange={update} />
          </div>
          <div className="avatar-outfit-card">
            <StyleChoices label={t('trousers')} field="avatar_trousers_style" options={TROUSER_STYLES} selected={fieldText(data.avatar_trousers_style) || 'straight'} onChange={update} />
            <ColorChoices label={t('trouserColor')} field="avatar_trousers_color" selected={clothingColorKey(data.avatar_trousers_color, 'plum')} onChange={update} />
          </div>
        </div>
      )}

      {section === 'accessories' && (
        <div className="avatar-outfit-grid">
          <div className="avatar-outfit-card">
            <StyleChoices label={t('hat')} field="avatar_hat_style" options={HAT_STYLES} selected={hatStyle} onChange={update} />
            {hatStyle !== 'none' && <ColorChoices label={t('hatColor')} field="avatar_hat_color" selected={clothingColorKey(data.avatar_hat_color, 'gold')} onChange={update} />}
          </div>
          <div className="avatar-outfit-card">
            <StyleChoices label={t('avatarGlasses')} field="avatar_glasses" options={AVATAR_GLASSES} selected={fieldText(data.avatar_glasses)} onChange={update} />
            <StyleChoices label={t('weapon')} field="avatar_weapon" options={WEAPONS} selected={fieldText(data.avatar_weapon) || 'none'} onChange={update} />
          </div>
        </div>
      )}

      {section === 'scene' && (
        <>
          <PortraitChoices label={t('avatarScene')} field="avatar_scene" options={SCENES} selected={fieldText(data.avatar_scene)} onChange={update} />
          <p className="avatar-frame-hint">{t('avatarFrameHint')}</p>
        </>
      )}
    </section>
  );
}
