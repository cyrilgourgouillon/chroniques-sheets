import { t } from '@/shared/i18n';
import { useEditing } from '@/shared/sheet/editing';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import Block from '@/shared/ui/blocks/Block';
import { Prose } from '@/shared/ui/blocks/Card';

export default function Notes() {
  const { data } = useSheet();
  const { edit } = useEditing();
  const notes = fieldText(data.notes);
  return (
    <Block title={t('notes')} id="notes" chapter="histoire" onEdit={() => edit({ kind: 'notes' })}>
      {notes.trim() ? <Prose value={notes} /> : <p className="empty">{t('emptyNotes')}</p>}
    </Block>
  );
}
