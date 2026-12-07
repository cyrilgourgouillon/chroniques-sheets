import Panel from '@/shared/ui/common/SheetPanel';
import TextAreaField from '@/shared/ui/fields/TextAreaField';

import { t } from '@/shared/i18n';

export default function NotesPanel() {
  return (
    <Panel id="notes" title={t('notes')} className="panel notes-panel">
      <TextAreaField name="notes" className="ef notes-textarea" placeholder={t('notesPlaceholder')} />
    </Panel>
  );
}
