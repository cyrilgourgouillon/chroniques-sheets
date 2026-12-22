import { readRollExpressions, withSheetValues } from '@/features/dice/model';
import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';

/** The dice of a row on one line. */
export const rollsSummary = (data: SheetData, field: string) => readRollExpressions(data, field)
  .map(({ name, expression }) => [withSheetValues(expression, data).replaceAll('-', '−'), name.trim()].filter(Boolean).join(' '))
  .filter(Boolean)
  .join(', ') || t('noneYet');

/** The first line of a text, without its Markdown. */
export const firstWords = (value: unknown) => fieldText(value)
  .replace(/[*_#>`]+|^\s*[-+]\s+/gm, '')
  .split('\n')
  .map((line) => line.trim())
  .find(Boolean) ?? t('nothingYet');
