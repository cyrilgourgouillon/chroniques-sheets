import type { ListRowProps } from '@/shared/hooks/useListPanel';
import FoldButton from '@/shared/ui/fields/FoldButton';
import LabeledField from '@/shared/ui/fields/LabeledField';
import RemoveRowButton from '@/shared/ui/fields/RemoveRowButton';
import SelectField from '@/shared/ui/fields/SelectField';
import TextAreaField from '@/shared/ui/fields/TextAreaField';
import RowGrip from '@/shared/ui/lists/RowGrip';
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
}: Pick<ListRowProps, 'index' | 'removable' | 'isRowEmpty' | 'removeRow'>) {
  const field = (name: string) => QUESTS.field(index, name);
  const [status] = useSheetField(field('statut'));
  const [folded, setFolded] = useSheetFlag(field('replie'));

  return (
    <article
      className={folded ? 'quest-card folded' : 'quest-card'}
      data-statut={status || undefined}
      data-sortable-row
    >
      <RowGrip row={index} />
      {removable && (
        <RemoveRowButton
          label={t('deleteQuest', { row: index + 1 })}
          confirm={!isRowEmpty(index)}
          onClick={() => removeRow(index)}
        />
      )}
      <div className="quest-head">
        <LabeledField label={t('title')} name={field('titre')} placeholder={t('questNumber', { row: index + 1 })} />
        <div>
          <div className="meta-label">{t('status')}</div>
          <SelectField name={field('statut')} options={QUEST_STATUSES} />
        </div>
        <FoldButton
          folded={folded}
          onToggle={() => setFolded(!folded)}
          label={t(folded ? 'expandQuest' : 'collapseQuest', { row: index + 1 })}
        />
      </div>

      {!folded && (
        <>
          <div className="quest-meta">
            <LabeledField label={t('questGiverNpc')} name={field('pnj')} placeholder={t('emptyOption')} />
            <LabeledField label={t('location')} name={field('lieu')} placeholder={t('emptyOption')} />
            <LabeledField label={t('reward')} name={field('recompense')} placeholder={t('emptyOption')} />
          </div>
          <div className="meta-label">{t('description')}</div>
          <TextAreaField
            name={field('description')}
            className="ef"
            placeholder={t('questRequestPlaceholder')}
          />
          <div className="meta-label">{t('notes')}</div>
          <TextAreaField
            name={field('notes')}
            className="ef"
            placeholder={t('questCluesPlaceholder')}
          />
        </>
      )}
    </article>
  );
}
