import { useSheet } from '@/shared/sheet/SheetContext';
import { t } from '@/shared/i18n';
import PixelAvatar, {
  AVATAR_HAIR_COLORS, AVATAR_RACES, avatarHairColorFor, avatarRaceFor,
} from './PixelAvatar';

const SHIRT_STYLES = [
  { value: 'tunic', labelKey: 'tunic' },
  { value: 'doublet', labelKey: 'doublet' },
  { value: 'robe', labelKey: 'robe' },
  { value: 'armor', labelKey: 'armorStyle' },
  { value: 'cape', labelKey: 'cape' },
  { value: 'tabard', labelKey: 'tabard' },
] as const;

const TROUSER_STYLES = [
  { value: 'straight', labelKey: 'straight' },
  { value: 'puffy', labelKey: 'puffy' },
  { value: 'leggings', labelKey: 'fitted' },
  { value: 'shorts', labelKey: 'short' },
  { value: 'greaves', labelKey: 'greaves' },
  { value: 'cargo', labelKey: 'cargo' },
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
] as const;

const COLORS = [
  { value: 'crimson', labelKey: 'scarlet', color: '#b84f48' },
  { value: 'ocean', labelKey: 'azure', color: '#397a9a' },
  { value: 'teal', labelKey: 'emerald', color: '#438b78' },
  { value: 'plum', labelKey: 'amethyst', color: '#775a91' },
  { value: 'gold', labelKey: 'honey', color: '#d09a3d' },
  { value: 'charcoal', labelKey: 'slate', color: '#4d5364' },
  { value: 'brown', labelKey: 'brown', color: '#8b5e3c' },
  { value: 'black', labelKey: 'black', color: '#27272a' },
  { value: 'white', labelKey: 'white', color: '#f3f1e9' },
] as const;

function StyleChoices({
  label, field, options, selected, onChange, className = '', asSelect = false,
}) {
  return (
    <fieldset className={`avatar-choice-group ${className}`.trim()}>
      <legend>{label}</legend>
      {asSelect ? (
        <select
          className="ef avatar-style-select"
          aria-label={label}
          value={selected}
          onChange={(event) => onChange(field, event.target.value)}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
          ))}
        </select>
      ) : (
        <div className="avatar-style-options">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              className="avatar-style-button"
              aria-pressed={selected === option.value}
              onClick={() => onChange(field, option.value)}
            >
              {t(option.labelKey)}
            </button>
          ))}
        </div>
      )}
    </fieldset>
  );
}

function ColorChoices({
  label, field, selected, onChange,
}) {
  return (
    <fieldset className="avatar-choice-group avatar-color-group">
      <legend>{label}</legend>
      <div className="avatar-color-options">
        {COLORS.map((color) => (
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
  const race = avatarRaceFor(data);
  const shirtStyle = data.avatar_shirt_style || 'tunic';
  const trousersStyle = data.avatar_trousers_style || 'straight';
  const shirtColor = data.avatar_shirt_color || 'teal';
  const trousersColor = data.avatar_trousers_color || 'plum';
  const gender = data.avatar_gender || 'male';
  const weapon = data.avatar_weapon || 'none';
  const hatStyle = data.avatar_hat_style || 'none';
  const hatColor = data.avatar_hat_color || 'gold';

  return (
    <section className="avatar-workshop" aria-label={t('avatarWorkshop')}>
      <div className="avatar-workshop-heading">
        <PixelAvatar data={data} />
        <div>
          <h3>{t('avatarTagline')}</h3>
          <p>{t('avatarIntro')}</p>
        </div>
      </div>

      <div className="avatar-identity-controls">
        <StyleChoices
          label={t('gender')}
          field="avatar_gender"
          options={GENDERS}
          selected={gender}
          onChange={update}
          className="avatar-gender-group"
        />

        <label className="avatar-race-field">
          <span>{t('spriteAncestry')}</span>
          <select className="ef" value={race} onChange={(event) => update('avatar_race', event.target.value)}>
            {AVATAR_RACES.map((option) => (
              <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
            ))}
          </select>
        </label>
      </div>

      <StyleChoices
        label={t('hairColor')}
        field="avatar_hair_color"
        options={AVATAR_HAIR_COLORS}
        selected={avatarHairColorFor(data.avatar_hair_color).value}
        onChange={update}
        asSelect
      />

      <div className="avatar-outfit-grid">
        <div className="avatar-outfit-card">
          <StyleChoices label={t('top')} field="avatar_shirt_style" options={SHIRT_STYLES} selected={shirtStyle} onChange={update} asSelect />
          <ColorChoices label={t('topColor')} field="avatar_shirt_color" selected={shirtColor} onChange={update} />
        </div>
        <div className="avatar-outfit-card">
          <StyleChoices label={t('trousers')} field="avatar_trousers_style" options={TROUSER_STYLES} selected={trousersStyle} onChange={update} asSelect />
          <ColorChoices label={t('trouserColor')} field="avatar_trousers_color" selected={trousersColor} onChange={update} />
        </div>
      </div>

      <div className="avatar-outfit-card avatar-hat-card">
        <StyleChoices label={t('hat')} field="avatar_hat_style" options={HAT_STYLES} selected={hatStyle} onChange={update} asSelect />
        {hatStyle !== 'none' && <ColorChoices label={t('hatColor')} field="avatar_hat_color" selected={hatColor} onChange={update} />}
      </div>

      <label className="avatar-race-field avatar-weapon-field">
        <span>{t('weapon')}</span>
        <select className="ef" value={weapon} onChange={(event) => update('avatar_weapon', event.target.value)}>
          {WEAPONS.map((option) => (
            <option key={option.value} value={option.value}>{t(option.labelKey)}</option>
          ))}
        </select>
      </label>
    </section>
  );
}
