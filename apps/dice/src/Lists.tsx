import { useEffect, useRef } from 'react';
import { biggestDie, DieShape, RollLine } from '@chroniques/dice-react';
import { Icon } from '@chroniques/ui/controls';
import {
  criticalIn, type Entry, type Favorite, type Formula, type Language,
} from './storage';
import { readTray } from './tray';
import { modeNote, type Translate } from './words';

interface FavoritesProps {
  t: Translate;
  favorites: readonly Favorite[];
  busy: boolean;
  /** Names and removes them, instead of rolling them. */
  isEditing: boolean;
  /** The one that was just kept: its name comes next. */
  fresh: number | null;
  setEditing: (isEditing: boolean) => void;
  launch: (roll: Formula) => void;
  rename: (id: number, label: string) => void;
  remove: (favorite: Favorite) => void;
  /** Gives back the last one that was removed. */
  restore?: () => void;
}

export function Favorites({
  t, favorites, busy, isEditing, fresh, setEditing, launch, rename, remove, restore,
}: FavoritesProps) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (isEditing && fresh !== null) list.current?.querySelector<HTMLInputElement>(`[data-id="${fresh}"] input`)?.focus();
  }, [isEditing, fresh]);
  return (
    <section className="favorites">
      <header>
        <h2>{t('Favoris', 'Favourites')}</h2>
        {isEditing && restore && <button type="button" className="quiet" title={t('Rendre le favori retiré', 'Bring the favourite back')} onClick={restore}>{t('Annuler', 'Undo')}</button>}
        {!!favorites.length && (
          <button type="button" className="quiet" aria-pressed={isEditing} onClick={() => setEditing(!isEditing)}>
            {isEditing ? t('Terminé', 'Done') : t('Modifier', 'Edit')}
          </button>
        )}
      </header>
      {!favorites.length && <p>{t('L’étoile à côté de la formule la garde ici.', 'The star beside the formula keeps it here.')}</p>}
      <ul ref={list} data-editing={isEditing || undefined}>
        {favorites.map((favorite) => {
          const { id, label, text } = favorite;
          const note = modeNote(t, favorite.mode);
          const sides = biggestDie(readTray(text) ?? { groups: [] });
          if (isEditing) {
            return (
              <li key={id} data-id={id}>
                <input
                  className="typed"
                  aria-label={`${t('Nom de', 'Name of')} ${text}`}
                  placeholder={t('Nom', 'Name')}
                  value={label}
                  maxLength={40}
                  enterKeyHint="done"
                  onChange={(event) => rename(id, event.target.value)}
                  onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) setEditing(false); }}
                />
                <small>{[text, note].filter(Boolean).join(', ')}</small>
                <button type="button" className="step" aria-label={`${t('Retirer', 'Remove')} ${label || text}`} title={t('Retirer', 'Remove')} onClick={() => remove(favorite)}><Icon name="close" /></button>
              </li>
            );
          }
          return (
            <li key={id}>
              <button type="button" className="chip" data-sides={sides} disabled={busy} onClick={() => launch(favorite)}>
                <DieShape sides={sides} />
                <span>
                  <b>{label || text}</b>
                  {(label || note) && <small>{[label && text, note].filter(Boolean).join(', ')}</small>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The hour today, the day before that. */
function timeOf(time: number, language: Language) {
  const date = new Date(time);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    : date.toLocaleDateString(language, { day: 'numeric', month: 'short' });
}

interface HistoryProps {
  t: Translate;
  language: Language;
  entries: readonly Entry[];
  busy: boolean;
  /** What was just thrown away can still come back. */
  canRestore: boolean;
  launch: (roll: Formula) => void;
  clear: () => void;
  restore: () => void;
}

export function History({
  t, language, entries, busy, canRestore, launch, clear, restore,
}: HistoryProps) {
  return (
    <section className="history">
      <header>
        <h2>{t('Derniers jets', 'Last rolls')}</h2>
        {!!entries.length && <button type="button" className="quiet" onClick={clear}>{t('Vider', 'Clear')}</button>}
        {canRestore && <button type="button" className="quiet" onClick={restore}>{t('Annuler', 'Undo')}</button>}
      </header>
      {!entries.length && <p role="status">{canRestore ? t('Historique vidé.', 'History cleared.') : t('Aucun jet pour le moment.', 'No rolls yet.')}</p>}
      <ol>
        {entries.map((entry) => (
          <li key={entry.time}>
            <button type="button" title={t('Relancer cette formule', 'Roll again')} disabled={busy} onClick={() => launch(entry)}>
              <time>{timeOf(entry.time, language)}</time>
              <RollLine label={entry.text} note={modeNote(t, entry.mode)} total={entry.total} detail={entry.detail} critical={criticalIn(entry)} />
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
