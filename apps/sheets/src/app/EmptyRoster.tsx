import { setLanguage, t, useLanguage } from '@/shared/i18n';
import { Family, Segments } from '@chroniques/ui/controls';
import Logo from '@chroniques/ui/logo';
import './EmptyRoster.css';

interface EmptyRosterProps {
  onCreate: () => void;
  /** Opens a sheet that is already filled in. */
  onTryExample: () => void;
  onImport: () => void;
  onPaste: () => void;
}

/** Shown until the browser holds a first character. The settings come with a sheet: the language is chosen here. */
export default function EmptyRoster({
  onCreate, onTryExample, onImport, onPaste,
}: EmptyRosterProps) {
  const language = useLanguage();
  return (
    <section className="empty-roster" id="empty-roster" aria-labelledby="empty-roster-title">
      <Logo className="empty-roster-mark" />
      <h2 id="empty-roster-title">{t('emptyCharacters')}</h2>
      <p>{t('emptyRosterHelp')}</p>
      <div className="empty-roster-actions">
        <button type="button" className="primary" onClick={onCreate}>
          <span aria-hidden="true">＋</span>
          {t('newCharacter')}
        </button>
        <button type="button" className="framed" onClick={onTryExample}>
          <span aria-hidden="true">☆</span>
          {t('tryExampleCharacter')}
        </button>
        <button type="button" className="framed" onClick={onImport}>
          <span aria-hidden="true">↑</span>
          {t('importCharacter')}
        </button>
        <button type="button" className="framed" onClick={onPaste}>
          <span aria-hidden="true">{'{}'}</span>
          {t('pasteCharacterJson')}
        </button>
      </div>
      <footer className="empty-roster-foot">
        <Segments label={t('language')} value={language} options={[{ value: 'fr', label: t('french') }, { value: 'en', label: t('english') }]} onPick={setLanguage} />
        <Family language={language} root={import.meta.env.BASE_URL} members={['portraits']} />
      </footer>
    </section>
  );
}
