import { fieldText } from '@/shared/sheet/fieldText';
import { useState } from 'react';
import { useSheet } from '@/shared/sheet/SheetContext';
import { t, type TranslationKey } from '@/shared/i18n';
import PixelAvatar, {
  AVATAR_HAIR_COLORS, AVATAR_RACES, avatarHairColorFor, avatarRaceFor, avatarRaceSelection,
} from './PixelAvatar';
import { CLOTHING_COLOR_OPTIONS, clothingColorKey } from './avatarColors';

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

const SECTIONS = [
  { id: 'portrait', label: 'avatarPortrait' },
  { id: 'outfit', label: 'avatarOutfit' },
  { id: 'accessories', label: 'avatarAccessories' },
] as const;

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

function ColorChoices({
  label, field, selected, onChange,
}: ChoiceProps) {
  const selection = CLOTHING_COLOR_OPTIONS.find((option) => option.value === selected);

  return (
    <fieldset className="avatar-color-group">
      <legend>{label}</legend>
      <span className="avatar-color-name">{selection && t(selection.labelKey)}</span>
      <div className="avatar-color-options">
        {CLOTHING_COLOR_OPTIONS.map((color) => (
          <button
            key={color.value}
            type="button"
            className="avatar-color-button"
            style={{ '--swatch': color.color } as React.CSSProperties}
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

export default function AvatarEditor() {
  const { data, update } = useSheet();
  const [section, setSection] = useState<(typeof SECTIONS)[number]['id']>('portrait');
  const race = AVATAR_RACES.find((option) => option.value === avatarRaceFor(data)) ?? AVATAR_RACES[0];
  const hatStyle = HAT_STYLES.find(({ value }) => value === data.avatar_hat_style)?.value ?? 'none';

  return (
    <section className="avatar-workshop" aria-label={t('avatarWorkshop')}>
      <div className="avatar-workshop-toolbar">
        <div className="avatar-workshop-heading">
          <div className="avatar-preview">
            <PixelAvatar data={data} />
          </div>
          <div>
            <h3>{t('avatarWorkshop')}</h3>
            <p>{t(race.labelKey)}</p>
          </div>
        </div>

        <div className="avatar-section-controls" role="group" aria-label={t('avatarWorkshop')}>
          {SECTIONS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={section === id} onClick={() => setSection(id)}>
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
          <StyleChoices
            label={t('hairColor')}
            field="avatar_hair_color"
            options={AVATAR_HAIR_COLORS}
            selected={avatarHairColorFor(data.avatar_hair_color).value}
            onChange={update}
          />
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
            <StyleChoices label={t('weapon')} field="avatar_weapon" options={WEAPONS} selected={fieldText(data.avatar_weapon) || 'none'} onChange={update} />
          </div>
        </div>
      )}
    </section>
  );
}
