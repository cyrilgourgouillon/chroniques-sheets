import { allowsAdvantage, formatDiceExpression, type RollMode } from '@chroniques/dice-core';
import { DieShape } from '@chroniques/dice-react';
import { useEffect, type ReactNode } from 'react';
import {
  changeDie, prepare, readTray, SIDES,
} from './tray';

const paths = {
  palette: 'M12 22a10 10 0 1 1 10-10c0 2.6-1.7 4-4 4h-3a2 2 0 0 0-1.8 2.9c.8 1.6.4 3.1-1.2 3.1ZM7 11h.1M10 7h.1M15 7h.1M18 11h.1',
  history: 'M3 4v6h6M3.6 9a9 9 0 1 1 .2 6M12 7v5l3.5 2',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  settings: 'M3 6h4m4 0h10M3 18h10m4 0h4M3 12h11m4 0h3M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0m-1 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  down: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M6 18L18 6',
  bolt: 'M14 2L4 14h7l-1 8 10-12h-7z',
  hand: 'M7 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7c0 8-9 9-12 4l-4-6q-1-4 4 0Z',
  replay: 'M4 5v6h6M4 11a8 8 0 1 1 1 5',
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export type Translate = (fr: string, en: string) => string;
export function modes(t: Translate) {
  return { normal: 'Normal', avantage: t('Avantage', 'Advantage'), desavantage: t('Désavantage', 'Disadvantage') };
}

interface ControlsProps {
  children: ReactNode;
  t: Translate;
  text: string;
  mode: RollMode;
  busy: boolean;
  edit: (text: string, mode: RollMode) => void;
  launch: () => void;
}

export function Controls({
  t, text, mode, busy, edit, launch, children,
}: ControlsProps) {
  const tray = readTray(text);
  const canChoose = !!tray && allowsAdvantage(tray);
  const valid = !!prepare(text, mode);
  const invalid = !!text && !valid;
  const names = modes(t);
  const modifier = tray?.modifier ?? 0;
  const change = (next: string) => {
    const parsed = readTray(next);
    edit(next, parsed && allowsAdvantage(parsed) ? mode : 'normal');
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
      if (event.target === document.body || (event.target instanceof Element && event.target.matches('.die, .count, .modifier button, #dice-size'))) {
        event.preventDefault();
        launch();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [launch, busy, valid]);
  return (
    <form className="controls" onSubmit={(event) => { event.preventDefault(); if (valid && !busy) launch(); }}>
      <div className="controls-heading">
        <h2>{t('Lancer de dés', 'Dice roller')}</h2>
        {children}
      </div>
      <fieldset disabled={busy}>
        <div className="palette">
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
        <div className="actions">
          <div className="formula">
            <label htmlFor="formula">{t('Formule', 'Formula')}</label>
            <div className="expression">
              <input
                id="formula"
                autoComplete="off"
                spellCheck={false}
                placeholder="2d6 + 3"
                value={text}
                aria-invalid={invalid}
                aria-describedby={invalid ? 'formula-error' : undefined}
                onChange={(event) => change(event.target.value)}
              />
              <button type="button" disabled={!text} aria-label={t('Effacer', 'Clear')} onClick={() => change('')}><Icon name="close" /></button>
            </div>
            {invalid && <div id="formula-error" role="alert">{t('Formule invalide ou plus de 40 dés', 'Invalid formula or more than 40 dice')}</div>}
          </div>
          <div className="modifier">
            <span>{t('Modificateur', 'Modifier')}</span>
            <div>
              <button type="button" disabled={!tray} onClick={() => adjust(-1)} aria-label={t('Diminuer', 'Decrease')}>−</button>
              <strong>
                {modifier > 0 && '+'}
                {modifier}
              </strong>
              <button type="button" disabled={!tray} onClick={() => adjust(1)} aria-label={t('Augmenter', 'Increase')}>+</button>
            </div>
          </div>
          <div className="mode">
            <label htmlFor="mode">{t('Type de jet', 'Roll type')}</label>
            <div>
              <select id="mode" disabled={!canChoose} value={mode} onChange={(event) => edit(text, event.target.value as RollMode)}>
                {Object.entries(names).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
              <Icon name="down" />
            </div>
          </div>
          <button className="launch" type="submit" disabled={busy || !valid}>
            <DieShape sides={20} facets />
            {t('Lancer', 'Roll')}
            <kbd aria-hidden="true">{t('Espace', 'Space')}</kbd>
          </button>
        </div>
      </fieldset>
    </form>
  );
}
