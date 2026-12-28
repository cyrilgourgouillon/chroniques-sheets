import { t } from '@/shared/i18n';
import Logo from '@chroniques/dice-react/logo';
import './EmptyRoster.css';

/** Shown until the browser holds a first character. */
export default function EmptyRoster({ onCreate, onImport, onPaste }: {
  onCreate: () => void; onImport: () => void; onPaste: () => void;
}) {
  return (
    <section className="empty-roster" id="empty-roster" aria-labelledby="empty-roster-title">
      <Logo className="empty-roster-mark" />
      <h2 id="empty-roster-title">{t('emptyCharacters')}</h2>
      <p>{t('emptyRosterHelp')}</p>
      <div className="empty-roster-actions">
        <button type="button" className="sheet-button empty-roster-create" onClick={onCreate}>
          <span aria-hidden="true">＋</span>
          {t('newCharacter')}
        </button>
        <button type="button" className="sheet-button" onClick={onImport}>
          <span aria-hidden="true">↑</span>
          {t('importCharacter')}
        </button>
        <button type="button" className="sheet-button empty-roster-paste" onClick={onPaste}>
          <span aria-hidden="true">{'{}'}</span>
          {t('pasteCharacterJson')}
        </button>
      </div>
    </section>
  );
}
