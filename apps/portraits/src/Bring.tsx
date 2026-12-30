import { useState } from 'react';
import { Drawer, FileButton, Section } from '@chroniques/ui/controls';
import type { Language } from '@chroniques/portrait';
import { readGuest, type Guest } from '@chroniques/portrait/crowd';
import { Picture } from '@chroniques/portrait/editor';
import { calledBy, describe } from './people';
import { charactersOfSheets } from './sheets';
import type { Translate } from './words';

/** Somebody from a sheet: a portrait that was copied there, or a whole file. */
export function Bring({
  t, language, welcome, onClose,
}: { t: Translate; language: Language; welcome: (guest: Guest) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const [isRefused, refuse] = useState(false);
  const [characters] = useState(() => charactersOfSheets(language));
  const read = (source: string) => {
    const guest = readGuest(source, language);
    refuse(!guest);
    if (guest) welcome(guest);
  };
  return (
    <Drawer side="left" title={t('Importer', 'Import')} closeLabel={t('Fermer', 'Close')} onClose={onClose}>
      {characters.length > 0 && (
        <Section title={t('Vos personnages', 'Your characters')}>
          <p className="aside">{t('Ceux de Chroniques Sheets, dans ce navigateur. Leur fiche n’est pas modifiée.', 'Those of Chroniques Sheets, in this browser. Their sheet does not change.')}</p>
          <div className="shelf">
            {characters.map((guest, seat) => (
              <button key={seat} type="button" title={describe(guest)} onClick={() => welcome(guest)}>
                <Picture isSmall kind="bust" fields={guest.fields} />
                <b>{calledBy(guest)}</b>
              </button>
            ))}
          </div>
        </Section>
      )}
      <Section title={t('Un portrait ou une fiche', 'A portrait or a sheet')}>
        <p className="aside">{t('Collez un portrait copié dans l’atelier de Sheets, ou choisissez le fichier d’une fiche. Seul le portrait est lu, et rien ne quitte ce navigateur.', 'Paste a portrait copied from the workshop of Sheets, or choose the file of a sheet. Only the portrait is read, and nothing leaves this browser.')}</p>
        <textarea
          className="typed"
          rows={5}
          value={text}
          aria-label={t('Portrait ou fiche', 'Portrait or sheet')}
          onChange={(event) => {
            setText(event.target.value);
            refuse(false);
          }}
        />
        <button type="button" className="primary" disabled={!text.trim()} onClick={() => read(text)}>{t('Importer', 'Import')}</button>
        <FileButton label={t('Choisir un fichier', 'Choose a file')} onRead={read} />
        <p className="hint" role="status" data-error={isRefused || undefined}>{isRefused ? t('Ce n’est ni un portrait ni une fiche.', 'This is neither a portrait nor a sheet.') : ''}</p>
      </Section>
    </Drawer>
  );
}
