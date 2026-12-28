import { t } from '@/shared/i18n';
import { useEditing } from '@/shared/sheet/editing';
import { fieldText } from '@/shared/sheet/fieldText';
import { QUEST_STATUSES } from '@/shared/sheet/questStatuses';
import { filledRows, type NamedRow } from '@/shared/sheet/rowLists';
import { useSheet } from '@/shared/sheet/SheetContext';
import { QUESTS } from '@/shared/sheet/sheetLists';
import Block from '@/shared/ui/blocks/Block';
import { Away, Card } from '@/shared/ui/blocks/Card';

const CLOSED = ['terminee', 'echouee', 'abandonnee'];

function QuestCard({ row, title }: NamedRow) {
  const { data } = useSheet();
  const read = (column: string) => fieldText(data[QUESTS.field(row, column)]).trim();
  const status = QUEST_STATUSES.find(({ value }) => value === read('statut'));
  return (
    <Card
      list="quetes"
      row={row}
      title={title}
      tags={[status && t(status.labelKey), read('pnj'), read('lieu')]}
      body={[read('description'), read('notes')].filter(Boolean).join('\n\n')}
      facts={read('recompense') ? [[t('reward'), read('recompense')]] : []}
    />
  );
}

export default function Quests() {
  const { data } = useSheet();
  const { edit, add } = useEditing();
  const rows = filledRows(data, 'quetes');
  const isClosed = ({ row }: NamedRow) => CLOSED.includes(fieldText(data[QUESTS.field(row, 'statut')]));
  const current = rows.filter((quest) => !isClosed(quest));
  const closed = rows.filter(isClosed);
  return (
    <Block
      title={t('quests')}
      id="quetes"
      chapter="histoire"
      addLabel={t('addQuest')}
      onAdd={() => add('quetes')}
      onOrder={rows.length > 1 ? () => edit({ kind: 'order', list: 'quetes' }) : undefined}
    >
      {current.length > 0 && <ul className="cards cards--wide">{current.map((quest) => <QuestCard key={quest.row} {...quest} />)}</ul>}
      {!current.length && <p className="empty">{t('emptyQuests')}</p>}
      <Away label={t('closedQuests')} names={closed.map(({ title }) => title || t('untitled'))}>
        {closed.map((quest) => <QuestCard key={quest.row} {...quest} />)}
      </Away>
    </Block>
  );
}
