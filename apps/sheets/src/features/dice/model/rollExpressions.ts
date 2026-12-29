import { parseDiceExpression } from '@chroniques/dice-core';
import type { SheetData } from '../../../shared/sheet/types';
import { withSheetValues } from './sheetReferences';

export type RollExpression = {
  expression: string;
  'name': string;
};

export function isStoredRollExpression(value: unknown): value is string | RollExpression {
  if (typeof value === 'string') return true;
  return value !== null && typeof value === 'object'
    && Object.hasOwn(value, 'expression') && Object.hasOwn(value, 'name')
    && 'expression' in value && typeof value.expression === 'string'
    && 'name' in value && typeof value.name === 'string';
}

export const readRollExpressions = (data: Record<string, unknown>, field: string): RollExpression[] => {
  const value = data[field];
  if (!Array.isArray(value)) return [];
  return value.filter(isStoredRollExpression).map((roll) => (
    typeof roll === 'string' ? { expression: roll, name: '' } : roll
  ));
};

/** The rolls ready to be thrown, references replaced by what they are worth. Those that cannot be read are left out. */
export const readyRollExpressions = (data: SheetData, field: string): RollExpression[] => readRollExpressions(data, field)
  .map((roll) => ({ ...roll, expression: withSheetValues(roll.expression, data) }))
  .filter(({ expression }) => parseDiceExpression(expression) !== null);
