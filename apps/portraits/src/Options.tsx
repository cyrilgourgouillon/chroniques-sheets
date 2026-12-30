import { useState } from 'react';
import {
  Choice, Drawer, Section, ThemePicker,
} from '@chroniques/ui/controls';
import type { Shelf } from './shelf';
import type { Settings } from './storage';
import type { Translate } from './words';

interface OptionsProps {
  t: Translate;
  settings: Settings;
  shelf: Shelf;
  change: (more: Partial<Settings>) => void;
  saveBackup: () => void;
  /** Says how many came back, or null when the file is not a backup. */
  restore: (text: string) => { added: number; known: number } | null;
  onClose: () => void;
}

export function Options({
  t, settings: { theme, language }, shelf, change, saveBackup, restore, onClose,
}: OptionsProps) {
  const [said, say] = useState<{ words: string; isError?: boolean }>({ words: '' });
  const bringBack = (text: string) => {
    const result = restore(text);
    if (!result) say({ words: t('Ce fichier n’est pas une sauvegarde de Portraits.', 'This file is not a backup of Portraits.'), isError: true });
    else say({ words: t(`${result.added} de retour, ${result.known} déjà là.`, `${result.added} back, ${result.known} already here.`) });
  };
  const date = shelf.savedAt === null ? null : new Date(shelf.savedAt).toLocaleDateString(language, { dateStyle: 'long' });
  return (
    <Drawer side="left" title={t('Réglages', 'Settings')} closeLabel={t('Fermer', 'Close')} onClose={onClose}>
      <ThemePicker label={t('Thème', 'Theme')} language={language} value={theme} onPick={(next) => change({ theme: next })} />
      <Section title={t('Langue', 'Language')}>
        <Choice label={t('Langue', 'Language')} value={language} options={[{ value: 'fr', label: 'Français' }, { value: 'en', label: 'English' }]} onPick={(next) => change({ language: next === 'en' ? 'en' : 'fr' })} />
      </Section>
      <Section title={t('Sauvegarde', 'Backup')}>
        <p className="aside">{t('Ceux que vous gardez ne sont que dans ce navigateur. Un fichier les ramène tous, avec leurs dossiers.', 'Those you keep are only in this browser. A file brings them all back, with their folders.')}</p>
        {date && <p className="aside">{t(`Dernière sauvegarde : ${date}.`, `Last backup: ${date}.`)}</p>}
        <button type="button" className="framed" disabled={!shelf.people.length} onClick={saveBackup}>{t('Sauvegarder dans un fichier', 'Save to a file')}</button>
        <label className="framed file">
          {t('Restaurer un fichier', 'Restore a file')}
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (event) => {
              const { target } = event;
              const [file] = target.files ?? [];
              if (!file) return;
              bringBack(await file.text());
              // The same file can be chosen again.
              target.value = '';
            }}
          />
        </label>
        <p className="hint" role="status" data-error={said.isError}>{said.words}</p>
      </Section>
    </Drawer>
  );
}
