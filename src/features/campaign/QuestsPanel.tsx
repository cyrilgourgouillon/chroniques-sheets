import { useEffect } from 'react';
import AddRowButton from '@/shared/ui/fields/AddRowButton';
import Panel from '@/shared/ui/common/SheetPanel';
import { QUESTS } from '@/shared/sheet/sheetLists';
import { useListRows } from '@/shared/hooks/useListRows';
import { range } from '@/shared/utils/range';
import { useSheet } from '@/shared/sheet/SheetContext';
import { t } from '@/shared/i18n';
import QuestCard from './QuestCard';

export default function QuestsPanel({ sectionRevealRequest }) {
  const {
    rowCount, removable, isRowEmpty, addRow, removeRow,
  } = useListRows(QUESTS);
  const { data, update } = useSheet();
  const statusFilter = data.quest_status_filter || 'all';
  useEffect(() => {
    if (sectionRevealRequest.id > 0 && sectionRevealRequest.section === 'quetes') {
      update('quest_status_filter', 'all');
    }
  }, [sectionRevealRequest, update]);

  const quests = range(rowCount).filter((index) => {
    const status = data[QUESTS.field(index, 'statut')];
    if (statusFilter === 'active') return status === 'proposee' || status === 'en_cours';
    return statusFilter === 'all' || status === statusFilter;
  });

  return (
    <Panel id="quetes" title={t('Journal de Quêtes')}>
      <div className="quest-filter-row">
        <label htmlFor="quest-status-filter">{t('Afficher')}</label>
        <select id="quest-status-filter" className="ef" value={statusFilter} onChange={(event) => update('quest_status_filter', event.target.value)}>
          <option value="all">{t('Toutes les quêtes')}</option>
          <option value="active">{t('Actives')}</option>
          <option value="terminee">{t('Terminées')}</option>
          <option value="echouee">{t('Échouées')}</option>
          <option value="abandonnee">{t('Abandonnées')}</option>
        </select>
        <span>
          {quests.length}
          {' '}
          {t('/')}
          {' '}
          {rowCount}
        </span>
      </div>
      <div className="quest-list">
        {quests.map((index) => (
          <QuestCard
            key={index}
            index={index}
            removable={removable}
            isRowEmpty={isRowEmpty}
            removeRow={removeRow}
          />
        ))}
      </div>
      {quests.length === 0 && <p className="filter-empty">{t('Aucune quête dans ce filtre.')}</p>}
      <AddRowButton label={t('Ajouter une quête')} onClick={() => { addRow(); update('quest_status_filter', 'all'); }} />
    </Panel>
  );
}
