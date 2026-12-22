import { useMemo, useState } from 'react';
import { parseIndividualFile } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import Modal from '@/shared/ui/common/Modal';
import { t, type TranslationKey } from '@/shared/i18n';

type Validity = 'empty' | 'valid' | 'invalid';

const VALIDITY_MESSAGES: Record<Validity, TranslationKey> = {
  empty: 'pasteCharacterJsonPending',
  valid: 'pasteCharacterJsonValid',
  invalid: 'pasteCharacterJsonInvalid',
};

function readValidity(json: string): Validity {
  if (!json.trim()) return 'empty';
  try {
    parseIndividualFile(json);
    return 'valid';
  } catch {
    return 'invalid';
  }
}

interface PasteCharacterFormProps {
  busy: boolean;
  /** Resolves to whether the character was added. */
  onAdd: (sheet: SheetData) => Promise<boolean>;
  onClose: () => void;
}

function PasteCharacterForm({ busy, onAdd, onClose }: PasteCharacterFormProps) {
  const [json, setJson] = useState('');
  const [error, setError] = useState('');
  const validity = useMemo(() => readValidity(json), [json]);

  const pasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setError(t('clipboardEmpty'));
        return;
      }
      setJson(text);
      setError('');
    } catch {
      setError(t('clipboardReadFailed'));
    }
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      if (await onAdd(parseIndividualFile(json))) onClose();
    } catch {
      setError(t('invalidPastedCharacterJson'));
    }
  };

  return (
    <form className="paste-character-form" onSubmit={submit}>
      <p id="paste-character-help">{t('pasteCharacterJsonHelp')}</p>
      <div className="paste-character-json-label">
        <label htmlFor="paste-character-json">{t('pasteCharacterJsonLabel')}</label>
        <button type="button" className="sheet-button" disabled={busy} onClick={pasteFromClipboard}>
          {t('pasteFromClipboard')}
        </button>
      </div>
      <textarea
        id="paste-character-json"
        className="ef paste-character-json"
        rows={12}
        value={json}
        onChange={(event) => {
          setJson(event.target.value);
          setError('');
        }}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? 'paste-character-help paste-character-error' : 'paste-character-help'}
        spellCheck={false}
        required
      />
      <p className="paste-character-validity" role="status" data-validity={validity}>
        {`${t('pasteCharacterJsonValidity')}: ${t(VALIDITY_MESSAGES[validity])}`}
      </p>
      {error && <p id="paste-character-error" role="alert">{error}</p>}
      <div className="paste-character-form-actions">
        <button type="submit" className="sheet-button" disabled={busy || !json.trim()}>
          {t('addPastedCharacter')}
        </button>
      </div>
    </form>
  );
}

export default function PasteCharacterDialog({ isOpen, ...form }: PasteCharacterFormProps & { isOpen: boolean }) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={form.onClose}
      title={t('pasteCharacterJsonTitle')}
      initialFocus="#paste-character-json"
      className="app-modal--paste-character"
    >
      {/* Mounted with the dialog, so it opens empty. */}
      {isOpen && <PasteCharacterForm {...form} />}
    </Modal>
  );
}
