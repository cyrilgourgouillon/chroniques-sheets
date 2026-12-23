import {
  useEffect, useId, useRef, useState,
} from 'react';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { FAVORITE_ROLLS_FIELD, isSameFavorite, readFavoriteRolls } from '../model/favoriteRolls';
import { withSheetValues } from '../model/sheetReferences';
import { RollChip } from './RollActions';

/** The rolls a character makes again and again. They stay in the bar at the bottom of the page. */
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
    <section className="tray-favorites" aria-labelledby={`${id}-title`}>
      <header>
        <h3 id={`${id}-title`}>{t('diceFavorites')}</h3>
        <button
          ref={pinButton}
          type="button"
          className="quiet"
          disabled={!valid && !adding}
          aria-expanded={adding}
          onClick={() => {
            if (adding) closeForm();
            else setAdding(true);
          }}
        >
          {t('pinDiceRoll')}
        </button>
      </header>
      {adding && (
        <form onSubmit={add}>
          <label htmlFor={id}>{t('diceFavoriteName')}</label>
          <div className="tray-field">
            <input id={id} ref={nameInput} type="text" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} autoComplete="off" />
            <button type="submit" className="primary" disabled={!valid || !name.trim()}>{t('saveDiceFavorite')}</button>
          </div>
        </form>
      )}
      {favorites.length > 0 ? (
        <ul>
          {favorites.map((favorite) => (
            <li key={`${favorite.name}\n${favorite.expression}`}>
              <RollChip fromSheet={false} roll={{ ...favorite, expression: withSheetValues(favorite.expression, data) }} />
              <button
                type="button"
                className="step"
                aria-label={t('removeDiceFavorite', { label: favorite.name, expression: favorite.expression })}
                onClick={() => update(FAVORITE_ROLLS_FIELD, favorites.filter((item) => !isSameFavorite(item, favorite)))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="hint">{t('diceFavoritesEmpty')}</p>}
    </section>
  );
}
