import { parseDiceExpression } from '@chroniques/dice-core';
import { withSheetValues } from './sheetReferences';
import { readRollExpressions, type RollExpression } from './rollExpressions';

export const FAVORITE_ROLLS_FIELD = 'jets_favoris';
/** Before 5.2 the favorites belonged to the browser, shared by every character. */
const SHARED_FAVORITES_KEY = 'perso_dice_favorites';

function readSharedFavorites(): RollExpression[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(SHARED_FAVORITES_KEY) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved.flatMap((item: { label?: unknown; expression?: unknown } | null) => (
      typeof item?.label === 'string' && typeof item.expression === 'string'
        ? [{ name: item.label, expression: item.expression }] : []
    ));
  } catch {
    return [];
  }
}

/** As typed: `withSheetValues` gives what they are worth. A character keeps the shared favorites until its own list is changed. */
export function readFavoriteRolls(data: Record<string, unknown>): RollExpression[] {
  const favorites = Array.isArray(data[FAVORITE_ROLLS_FIELD])
    ? readRollExpressions(data, FAVORITE_ROLLS_FIELD)
    : readSharedFavorites();
  return favorites.filter(({ name, expression }) => Boolean(name.trim()) && parseDiceExpression(withSheetValues(expression, data)) !== null);
}

export const isSameFavorite = (a: RollExpression, b: RollExpression) => a.name === b.name && a.expression === b.expression;
