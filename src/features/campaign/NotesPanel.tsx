import Panel from '@/shared/ui/common/SheetPanel';
import TextAreaField from '@/shared/ui/fields/TextAreaField';

export default function NotesPanel() {
  return (
    <Panel id="notes" title="Notes" className="panel notes-panel">
      <TextAreaField name="notes" className="ef notes-textarea" placeholder="Ajoutez vos notes ici..." />
    </Panel>
  );
}
