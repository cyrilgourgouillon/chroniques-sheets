import { t } from '@/shared/i18n';
import { QUEST_STATUSES } from '@/shared/sheet/questStatuses';
import { useSheetField } from '@/shared/sheet/SheetContext';
import { QUESTS } from '@/shared/sheet/sheetLists';
import {
  Choice, Section, TextLine, Write,
} from '../fields';

export default function QuestPanel({ row }: { row: number }) {
  const at = (column: string) => QUESTS.field(row, column);
  const [status, setStatus] = useSheetField(at('statut'));
  return (
    <>
      <Section title={t('questStatusQuestion')}>
        <Choice label={t('status')} value={status} options={QUEST_STATUSES.map(({ value, labelKey }) => ({ value, label: t(labelKey) }))} onPick={setStatus} />
      </Section>
      <Section title={t('questGoalQuestion')}><Write label={t('questGoal')} field={at('description')} placeholder={t('questGoalHint')} /></Section>
      <Section title={t('questWhoQuestion')}>
        <TextLine label={t('questGiver')} field={at('pnj')} placeholder={t('questGiverHint')} />
        <TextLine label={t('location')} field={at('lieu')} placeholder={t('questPlaceHint')} />
        <TextLine label={t('reward')} field={at('recompense')} placeholder={t('questRewardHint')} />
      </Section>
      <Section title={t('questCluesQuestion')}><Write label={t('questClues')} field={at('notes')} placeholder={t('questCluesHint')} /></Section>
    </>
  );
}
