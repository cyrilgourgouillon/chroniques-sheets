import { useCallback, useRef } from 'react';
import { downloadSheet, parseSheet, readFileAsText } from '@/shared/sheet/model';
import type { NotifyStatus } from '@/shared/types/status';

import { t } from '@/shared/i18n';

interface UseSheetFileOptions {
  data: Record<string, any>;
  onImport: (sheet: Record<string, any>) => void;
  notify: NotifyStatus;
}

/** Wires the hidden file input to sheet import, and the toolbar button to sheet export. */
export function useSheetFile({
  data, onImport, notify,
}: UseSheetFileOptions) {
  const inputRef = useRef<HTMLInputElement>(null);

  const openPicker = useCallback(() => inputRef.current?.click(), []);

  const importFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const input = event.currentTarget;
      const file = input.files?.[0];
      input.value = '';
      if (!file) return;
      let sheet;
      try {
        sheet = parseSheet(await readFileAsText(file));
      } catch {
        notify(t('Fichier JSON invalide'), 'error');
        return;
      }
      const name = String(sheet.nom_personnage || file.name);
      // eslint-disable-next-line no-alert -- the native dialog is enough for this rare, blocking choice
      if (!window.confirm(t(`Remplacer la fiche actuelle par « ${name} » ?\n\nLa fiche actuelle sera perdue si vous ne l’avez pas sauvegardée.`))) {
        notify(t('Chargement annulé'), 'info');
        return;
      }
      onImport(sheet);
      notify(t('✓ Fichier chargé'), 'success');
    },
    [onImport, notify],
  );

  const exportFile = useCallback(() => notify(t(`✓ ${downloadSheet(data)} téléchargé`), 'success'), [data, notify]);

  return {
    inputRef, openPicker, importFile, exportFile,
  };
}
