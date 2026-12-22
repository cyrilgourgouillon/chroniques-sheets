import {
  useEffect, useId, useRef, useState,
} from 'react';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { useDice } from '../context/DiceContext';
import { withSheetValues } from '../model/sheetReferences';
import { allowsAdvantage, parseDiceExpression } from '../model/dice';
import { ROLL_MODES } from '../model/diceTypes';
import { FAVORITE_ROLLS_FIELD, isSameFavorite, readFavoriteRolls } from '../model/favoriteRolls';
import type { RollExpression } from '../model/rollExpressions';
import { RollModeButton } from './RollButton';

/** One click rolls. A favorite check also offers advantage. */
function FavoriteButton({ favorite: { name, expression } }: { favorite: RollExpression }) {
  const { rollExpression } = useDice();
  const parsed = parseDiceExpression(expression);
  const content = (
    <>
      <span>{name}</span>
      <small>{expression}</small>
    </>
  );
  if (parsed && allowsAdvantage(parsed)) {
    return (
      <RollModeButton
        label={name}
        buttonLabel={`${name} ${expression}`}
        className="sheet-button dice-favorite-roll"
        modes={ROLL_MODES}
        onRoll={(mode) => rollExpression(expression, { name, mode, inTray: true })}
      >
        {content}
      </RollModeButton>
    );
  }
  return (
    <button
      type="button"
      className="sheet-button dice-favorite-roll"
      onClick={() => rollExpression(expression, { name, inTray: true })}
    >
      {content}
    </button>
  );
}

export default function DiceFavorites({ expression, valid }: { expression: string; valid: boolean }) {
  const { data, update } = useSheet();
  const favorites = readFavoriteRolls(data);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const pinButton = useRef<HTMLButtonElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => {
    if (adding) nameInput.current?.focus();
  }, [adding]);

  const closeForm = () => {
    setAdding(false);
    setName('');
    pinButton.current?.focus();
  };

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    if (!valid || !name.trim()) return;
    const favorite = { name: name.trim(), expression: expression.trim() };
    if (!favorites.some((item) => isSameFavorite(item, favorite))) update(FAVORITE_ROLLS_FIELD, [...favorites, favorite]);
    closeForm();
  };

  return (
    <section className="dice-favorites" aria-labelledby={`${id}-title`}>
      <div className="dice-favorites-header">
        <h3 id={`${id}-title`}>{t('diceFavorites')}</h3>
        <button
          ref={pinButton}
          type="button"
          className="sheet-button"
          disabled={!valid && !adding}
          aria-expanded={adding}
          onClick={() => {
            if (adding) closeForm();
            else setAdding(true);
          }}
        >
          {t('pinDiceRoll')}
        </button>
      </div>
      {adding && (
        <form className="dice-expression" onSubmit={add}>
          <label htmlFor={id}>{t('diceFavoriteName')}</label>
          <div className="dice-expression-controls">
            <input
              id={id}
              ref={nameInput}
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={80}
              autoComplete="off"
            />
            <button type="submit" className="dice-submit" disabled={!valid || !name.trim()}>{t('saveDiceFavorite')}</button>
          </div>
        </form>
      )}
      {favorites.length > 0 && (
        <ul className="dice-favorites-list">
          {favorites.map((favorite) => (
            <li key={`${favorite.name}\n${favorite.expression}`}>
              <FavoriteButton favorite={{ ...favorite, expression: withSheetValues(favorite.expression, data) }} />
              <button
                type="button"
                className="sheet-button dice-favorite-remove"
                aria-label={t('removeDiceFavorite', { label: favorite.name, expression: favorite.expression })}
                onClick={() => update(FAVORITE_ROLLS_FIELD, favorites.filter((item) => !isSameFavorite(item, favorite)))}
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
