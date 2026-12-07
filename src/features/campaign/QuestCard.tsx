import FoldButton from '@/shared/ui/fields/FoldButton';
import LabeledField from '@/shared/ui/fields/LabeledField';
import RemoveRowButton from '@/shared/ui/fields/RemoveRowButton';
import SelectField from '@/shared/ui/fields/SelectField';
import TextAreaField from '@/shared/ui/fields/TextAreaField';
import { QUESTS } from '@/shared/sheet/sheetLists';
import { QUEST_STATUSES } from '@/shared/sheet/questStatuses';
import { useSheetField, useSheetFlag } from '@/shared/sheet/SheetContext';

import { t } from '@/shared/i18n';
/**
 * One quest. Finished quests are folded rather than deleted — the title, the
 * status and every note stay in the sheet, just out of the way.
 */
export default function QuestCard({
  index, removable, isRowEmpty, removeRow,
}) {
  const field = (name) => QUESTS.field(index, name);
  const [status] = useSheetField(field('statut'));
  const [folded, setFolded] = useSheetFlag(field('replie'));

  return (
    <article
      className={folded ? 'quest-card folded' : 'quest-card'}
      data-statut={status || undefined}
    >
      {removable && (
        <RemoveRowButton
          label={t(`Supprimer la quête ${index + 1}`)}
          confirm={!isRowEmpty(index)}
          onClick={() => removeRow(index)}
        />
      )}
      <div className="quest-head">
        <LabeledField label={t('📜 Titre')} name={field('titre')} placeholder={t(`Quête ${index + 1}`)} />
        <div>
          <div className="meta-label">{t('⚑ Statut')}</div>
          <SelectField name={field('statut')} options={QUEST_STATUSES} />
        </div>
        <FoldButton
          folded={folded}
          onToggle={() => setFolded(!folded)}
          label={folded ? `Développer la quête ${index + 1}` : `Replier la quête ${index + 1}`}
        />
      </div>

      {!folded && (
        <>
          <div className="quest-meta">
            <LabeledField label={t('🧝 Donneur (PNJ)')} name={field('pnj')} placeholder={t('—')} />
            <LabeledField label={t('📍 Lieu')} name={field('lieu')} placeholder={t('—')} />
            <LabeledField label={t('💰 Récompense')} name={field('recompense')} placeholder={t('—')} />
          </div>
          <div className="meta-label">{t('📖 Description')}</div>
          <TextAreaField
            name={field('description')}
            className="ef"
            placeholder={t('Ce que le PNJ demande…')}
          />
          <div className="meta-label">{t('🖊️ Notes')}</div>
          <TextAreaField
            name={field('notes')}
            className="ef"
            placeholder={t('Indices, PNJ rencontrés, pistes…')}
          />
        </>
      )}
    </article>
  );
}
