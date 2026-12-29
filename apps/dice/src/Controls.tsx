import { allowsAdvantage, formatDiceExpression, type RollMode } from '@chroniques/dice-core';
import { DieShape } from '@chroniques/dice-react';
import { useEffect } from 'react';
import { Icon } from './Icon';
import type { Formula } from './storage';
import {
  changeDie, prepare, readTray, SIDES,
} from './tray';
import { modeNames, type Translate } from './words';

/** From the worst to the best, as in Sheets. */
const TURNS: readonly RollMode[] = ['desavantage', 'normal', 'avantage'];

interface ControlsProps extends Formula {
  t: Translate;
  busy: boolean;
  isFavorite: boolean;
  edit: (next: Formula) => void;
  launch: () => void;
  keep: () => void;
}

export function Controls({
  t, text, mode, busy, isFavorite, edit, launch, keep,
}: ControlsProps) {
  const tray = readTray(text);
  const canChoose = !!tray && allowsAdvantage(tray);
  const valid = !!prepare(text, mode);
  const invalid = !!text && !valid;
  const names = modeNames(t);
  const modifier = tray?.modifier ?? 0;
  const change = (next: string) => {
    const parsed = readTray(next);
    edit({ text: next, mode: parsed && allowsAdvantage(parsed) ? mode : 'normal' });
  };
  const step = (sides: number, amount: number) => {
    const next = changeDie(tray, sides, amount);
    if (!next || readTray(next)) change(next);
  };
  const adjust = (amount: number) => {
    if (tray) change(formatDiceExpression({ ...tray, modifier: modifier + amount }));
  };
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat || busy || !valid || document.querySelector('dialog[open]')) return;
      if (event.target === document.body || (event.target instanceof Element && event.target.matches('.die, .count, .modifier button, .modes input'))) {
        event.preventDefault();
        launch();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [launch, busy, valid]);

  return (
    <form className="controls" onSubmit={(event) => { event.preventDefault(); if (valid && !busy) launch(); }}>
      <fieldset disabled={busy}>
        <legend className="unseen">{t('Dés à lancer', 'Dice to roll')}</legend>
        <div className="wells">
          {SIDES.map((sides) => {
            const count = tray?.groups.reduce((sum, group) => sum + (group.sides === sides ? group.count : 0), 0) ?? 0;
            return (
              <div className="slot" key={sides} data-sides={sides}>
                <button type="button" className="die" data-selected={!!count} aria-label={`${t('Ajouter', 'Add')} d${sides}`} onClick={() => step(sides, 1)} onContextMenu={(event) => { event.preventDefault(); step(sides, -1); }}>
                  <span className="face">
                    <DieShape sides={sides} />
                    <b>{sides === 100 ? '%' : sides}</b>
                  </span>
                </button>
                {!!count && <button type="button" className="count" title={`${t('Retirer', 'Remove')} d${sides}`} aria-label={`${t('Retirer', 'Remove')} d${sides}`} onClick={() => step(sides, -1)}>{count}</button>}
              </div>
            );
          })}
        </div>
        <div className="formula">
          <input
            aria-label={t('Formule', 'Formula')}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder="2d6 + 3"
            value={text}
            aria-invalid={invalid}
            aria-describedby={invalid ? 'formula-error' : undefined}
            onChange={(event) => change(event.target.value)}
          />
          <button type="button" disabled={!text} aria-label={t('Effacer', 'Clear')} title={t('Effacer', 'Clear')} onClick={() => change('')}><Icon name="close" /></button>
          <button type="button" className="star" disabled={!valid} aria-pressed={isFavorite} aria-label={t('Garder dans les favoris', 'Keep in favourites')} title={isFavorite ? t('Retirer des favoris', 'Remove from favourites') : t('Garder dans les favoris', 'Keep in favourites')} onClick={keep}><Icon name="star" /></button>
          {invalid && <div id="formula-error" role="alert">{t('Formule invalide, ou plus de 40 dés', 'Invalid formula, or more than 40 dice')}</div>}
        </div>
        <div className="modifier" role="group" aria-label={t('Modificateur', 'Modifier')}>
          <button type="button" disabled={!tray} onClick={() => adjust(-1)} aria-label={t('Diminuer', 'Decrease')}>−</button>
          <strong>
            {modifier > 0 && '+'}
            {modifier < 0 ? `−${Math.abs(modifier)}` : modifier}
          </strong>
          <button type="button" disabled={!tray} onClick={() => adjust(1)} aria-label={t('Augmenter', 'Increase')}>+</button>
        </div>
        <div className="modes" role="radiogroup" aria-label={t('Type de jet', 'Roll type')} data-idle={!canChoose || undefined} title={canChoose ? undefined : t('Il faut un seul d20', 'It takes a single d20')}>
          {TURNS.map((turn) => (
            <label key={turn} htmlFor={`mode-${turn}`}>
              <input type="radio" id={`mode-${turn}`} name="mode" value={turn} disabled={!canChoose} checked={mode === turn} onChange={() => edit({ text, mode: turn })} />
              <span>{names[turn]}</span>
            </label>
          ))}
        </div>
        <button className="launch" type="submit" disabled={busy || !valid}>
          <DieShape sides={20} facets />
          {t('Lancer', 'Roll')}
          <kbd aria-hidden="true">{t('Espace', 'Space')}</kbd>
        </button>
      </fieldset>
    </form>
  );
}
