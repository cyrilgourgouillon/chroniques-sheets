import {
  useEffect, useId, useRef, useState,
} from 'react';
import { t } from '@/shared/i18n';
import { useDice } from '../context/DiceContext';
import { parseDiceExpression } from '../model/dice';

const STORAGE_KEY = 'perso_dice_favorites';

type Favorite = { label: string; expression: string };

const readFavorites = (raw: string | null): Favorite[] => {
  try {
    const saved: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(saved) ? saved.filter((item) => (
      typeof item?.label === 'string' && item.label.trim()
      && typeof item.expression === 'string' && parseDiceExpression(item.expression)
    )) : [];
  } catch {
    return [];
  }
};

const loadFavorites = () => {
  try {
    return readFavorites(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
};

const favoriteKey = ({ label, expression }: Favorite) => JSON.stringify([label, expression]);

export default function DiceFavorites({ expression, valid }: { expression: string; valid: boolean }) {
  const { rollExpression } = useDice();
  const [favorites, setFavorites] = useState(loadFavorites);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState(false);
  const pinButton = useRef<HTMLButtonElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setFavorites(readFavorites(event.newValue));
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    if (adding) nameInput.current?.focus();
  }, [adding]);

  const save = (change: (current: Favorite[]) => Favorite[]) => {
    try {
      const storage = window.localStorage;
      const next = change(readFavorites(storage.getItem(STORAGE_KEY)));
      storage.setItem(STORAGE_KEY, JSON.stringify(next));
      setFavorites(next);
      setError(false);
      return true;
    } catch {
      setError(true);
      return false;
    }
  };

  const closeForm = () => {
    setAdding(false);
    setName('');
    pinButton.current?.focus();
  };

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    if (!valid || !name.trim()) return;
    const favorite = { label: name.trim(), expression: expression.trim() };
    if (save((current) => (
      current.some((item) => favoriteKey(item) === favoriteKey(favorite)) ? current : [...current, favorite]
    ))) closeForm();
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
            <li key={favoriteKey(favorite)}>
              <button
                type="button"
                className="sheet-button dice-favorite-roll"
                onClick={() => rollExpression(favorite.expression, favorite.label, { inTray: true })}
              >
                <span>{favorite.label}</span>
                <small>{favorite.expression}</small>
              </button>
              <button
                type="button"
                className="sheet-button dice-favorite-remove"
                aria-label={t('removeDiceFavorite', favorite)}
                onClick={() => save((current) => current.filter((item) => favoriteKey(item) !== favoriteKey(favorite)))}
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="dice-expression-hint" data-error role="alert">{t('diceFavoriteStorageError')}</p>}
    </section>
  );
}
