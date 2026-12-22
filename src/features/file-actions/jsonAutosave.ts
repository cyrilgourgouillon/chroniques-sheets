import { t } from '@/shared/i18n';
import { parseSheet } from '@/shared/sheet/model';

export const JSON_AUTOSAVE_DELAY_MS = 1000;

export function parseJsonDraft(text: string) {
  try {
    return { value: parseSheet(text), error: '' };
  } catch (error) {
    return { value: null, error: error instanceof Error ? error.message : t('invalidJson') };
  }
}

export function scheduleJsonAutosave(
  text: string,
  save: (data: ReturnType<typeof parseSheet>) => void,
  delay = JSON_AUTOSAVE_DELAY_MS,
) {
  const { value } = parseJsonDraft(text);
  if (!value) return () => {};

  const timer = setTimeout(() => save(value), delay);
  return () => clearTimeout(timer);
}
