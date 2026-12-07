import { useRef } from 'react';
import {
  downloadRawFile, downloadSheet, parseCollectionFile, parseIndividualFile, readFileAsText,
  serializeCollectionFile, type CharacterCollection,
} from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import type { NotifyStatus } from '@/shared/types/status';
import { t } from '@/shared/i18n';

interface UseSheetFileOptions {
  getDraft: () => SheetData;
  onImport: (sheet: SheetData) => void;
  onCollectionFile: (collection: CharacterCollection) => void;
  getCollection: () => Promise<CharacterCollection | null>;
  notify: NotifyStatus;
}

export function useSheetFile({
  getDraft, onImport, onCollectionFile, getCollection, notify,
}: UseSheetFileOptions) {
  const inputRef = useRef<HTMLInputElement>(null);
  const mode = useRef<'character' | 'collection'>('character');

  const openPicker = (kind: typeof mode.current) => {
    mode.current = kind;
    inputRef.current?.click();
  };

  const importFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    const kind = mode.current;
    input.value = '';
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      if (!input.isConnected) return;
      if (kind === 'collection') onCollectionFile(parseCollectionFile(text));
      else onImport(parseIndividualFile(text));
    } catch {
      if (!input.isConnected) return;
      notify(t(kind === 'collection' ? 'invalidCollectionFile' : 'invalidCharacterFile'), 'error');
    }
  };

  const exportFile = () => notify(t('fileDownloaded', { name: downloadSheet(getDraft()) }), 'success');
  const exportAll = async () => {
    const collection = await getCollection();
    if (!collection) return;
    const name = downloadRawFile(serializeCollectionFile(collection), 'characters-backup.json');
    notify(t('fileDownloaded', { name }), 'success');
  };

  return {
    inputRef, openPicker, importFile, exportFile, exportAll,
  };
}
