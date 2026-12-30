import { parseIndividualFile } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import type { Language } from '@/shared/i18n';

/** Isolde, a bard with a little of everything: the example of the docs. She only comes when she is asked for. */
const EXAMPLES: Record<Language, () => Promise<{ default: unknown }>> = {
  /* eslint-disable import/no-relative-packages -- the docs belong to the whole workspace */
  fr: () => import('../../../../../docs/exemple-personnage.json'),
  en: () => import('../../../../../docs/exemple-personnage.en.json'),
  /* eslint-enable import/no-relative-packages */
};

export async function loadExample(language: Language): Promise<SheetData> {
  const { default: file } = await EXAMPLES[language]();
  return parseIndividualFile(JSON.stringify(file));
}
