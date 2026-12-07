import LabeledField from '@/shared/ui/fields/LabeledField';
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

/** "Elfe · Magicien / Évocation", dropping the separators of whatever is missing. */
const identitySummary = (data) => {
  const parts = [data.classe, data.sous_classe].map((part) => part?.trim()).filter(Boolean);
  return [data.espece?.trim(), parts.join(' / ')].filter(Boolean).join(' · ');
};

export default function IdentityBlock({ onOpenAppearance }) {
  const { data } = useSheet();
  const name = data.nom_personnage?.trim();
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
          <div className={name ? 'char-name ef-display' : 'char-name ef-display unnamed'}>
            {name || t('unnamed')}
          </div>
          {summary && <div className="char-name-sub">{summary}</div>}
        </div>
      </div>
      <div className="identity-fields">
        {IDENTITY_FIELDS.map((field) => (
          <LabeledField key={field.name} name={field.name} label={t(field.labelKey)} />
        ))}
      </div>
    </div>
  );
}
