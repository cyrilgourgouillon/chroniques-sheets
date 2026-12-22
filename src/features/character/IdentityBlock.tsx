import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import { useState } from 'react';
import LabeledField from '@/shared/ui/fields/LabeledField';
import TextAreaField from '@/shared/ui/fields/TextAreaField';
import { useSheet } from '@/shared/sheet/SheetContext';
import { PixelAvatar } from '@/features/appearance';

import { t } from '@/shared/i18n';

const IDENTITY_FIELDS = [
  { labelKey: 'characterName' as const, name: 'nom_personnage' },
  { labelKey: 'characterBackground' as const, name: 'historique' },
  { labelKey: 'characterClass' as const, name: 'classe' },
  { labelKey: 'subclass' as const, name: 'sous_classe' },
  { labelKey: 'species' as const, name: 'espece' },
  { labelKey: 'alignment' as const, name: 'alignement' },
];

const PERSONALITY_FIELDS = [
  { labelKey: 'personalityTraits', name: 'trait_personnalite' },
  { labelKey: 'ideals', name: 'ideal' },
  { labelKey: 'bonds', name: 'lien' },
  { labelKey: 'flaws', name: 'defaut' },
] as const;

/** "Elfe · Magicien / Évocation", dropping the separators of whatever is missing. */
const identitySummary = (data: SheetData) => {
  const parts = [data.classe, data.sous_classe].map((part) => fieldText(part).trim()).filter(Boolean);
  return [fieldText(data.espece).trim(), parts.join(' / ')].filter(Boolean).join(' · ');
};

export default function IdentityBlock({ onOpenAppearance }: { onOpenAppearance: () => void }) {
  const { data } = useSheet();
  const [personalityExpanded, setPersonalityExpanded] = useState(true);
  const characterName = fieldText(data.nom_personnage).trim();
  const summary = identitySummary(data);

  return (
    <div className="char-name-block" data-heading={t('adventurerSheet')}>
      <div className="char-title-line">
        <button
          type="button"
          className="avatar-edit-trigger"
          aria-label={t('openCharacterAppearance')}
          title={t('editAppearance')}
          onClick={onOpenAppearance}
        >
          <PixelAvatar data={data} />
        </button>
        <div className="char-title-copy">
          <div className={characterName ? 'char-name ef-display' : 'char-name ef-display unnamed'}>
            {characterName || t('unnamed')}
          </div>
          {summary && <div className="char-name-sub">{summary}</div>}
        </div>
      </div>
      <div className="identity-fields">
        {IDENTITY_FIELDS.map((field) => (
          <LabeledField key={field.name} name={field.name} label={t(field.labelKey)} />
        ))}
      </div>
      <section
        className={personalityExpanded ? 'identity-personality' : 'identity-personality collapsed'}
        aria-labelledby="identity-personality-title"
      >
        <h2 className="section-heading" id="identity-personality-title">
          <button
            type="button"
            className="section-title"
            aria-expanded={personalityExpanded}
            aria-controls="identity-personality-fields"
            onClick={() => setPersonalityExpanded((expanded) => !expanded)}
          >
            {t('personality')}
            <span className="fold-caret" aria-hidden="true" />
          </button>
        </h2>
        <div className="identity-fields" id="identity-personality-fields" hidden={!personalityExpanded}>
          {PERSONALITY_FIELDS.map(({ labelKey, name }) => (
            <div key={name}>
              <label className="meta-label" htmlFor={`identity-${name}`}>{t(labelKey)}</label>
              <TextAreaField id={`identity-${name}`} name={name} rows={5} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
