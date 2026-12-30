import { useState } from 'react';
import { Drawer, Section } from '@chroniques/ui/controls';
import type { Language } from '@chroniques/portrait';
import type { Guest } from '@chroniques/portrait/crowd';
import { readGuest } from './reading';
import type { Translate } from './words';

/** Somebody from a sheet: a portrait that was copied there, or a whole file. */
export function Bring({
  t, language, welcome, onClose,
}: { t: Translate; language: Language; welcome: (guest: Guest) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const [isRefused, refuse] = useState(false);
  const read = (source: string) => {
    const guest = readGuest(source, language);
    refuse(!guest);
    if (guest) welcome(guest);
  };
  return (
    <Drawer side="left" title={t('Importer', 'Import')} closeLabel={t('Fermer', 'Close')} onClose={onClose}>
      <Section title={t('Depuis Chroniques Sheets', 'From Chroniques Sheets')}>
        <p className="aside">{t('Collez un portrait copié dans l’atelier, ou choisissez le fichier d’une fiche. Seul le portrait est lu, et rien ne quitte ce navigateur.', 'Paste a portrait copied from the workshop, or choose the file of a sheet. Only the portrait is read, and nothing leaves this browser.')}</p>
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
        <label className="framed file">
          {t('Choisir un fichier', 'Choose a file')}
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (event) => {
              const [file] = event.target.files ?? [];
              if (file) read(await file.text());
            }}
          />
        </label>
        <p className="hint" role="status" data-error={isRefused || undefined}>{isRefused ? t('Ce n’est ni un portrait ni une fiche.', 'This is neither a portrait nor a sheet.') : ''}</p>
      </Section>
    </Drawer>
  );
}
