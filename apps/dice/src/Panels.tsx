import type { CSSProperties } from 'react';
import {
  DICE_SETS, hasOneColor, keepsItsD20, swatchOf,
} from '@chroniques/dice-3d';
import { gemNames, setNames } from '@chroniques/dice-3d/names';
import { CLASSIC_THEMES, themeNames } from '@chroniques/ui';
import { Choice, Switch } from '@chroniques/ui/controls';
import { DICE_COLORS, type Settings } from './storage';
import { SIZE } from './tray';
import { VELVET_NAMES, VELVETS } from './velvets';
import type { Translate } from './words';

interface PanelProps {
  t: Translate;
  settings: Settings;
  change: (next: Partial<Settings>) => void;
}

export function Appearance({ t, settings, change }: PanelProps) {
  const {
    theme, set, color, velvet, size, language,
  } = settings;
  const isWhole = hasOneColor(set);
  return (
    <>
      <details className="themes">
        <summary>
          <strong>{t('Thème', 'Theme')}</strong>
          {themeNames[theme][language]}
          <i data-theme={theme} />
        </summary>
        <div role="group" aria-label={t('Thème', 'Theme')}>
          {CLASSIC_THEMES.map(({ value }) => (
            <button type="button" key={value} aria-pressed={value === theme} onClick={() => change({ theme: value })}>
              <i data-theme={value} />
              {themeNames[value][language]}
            </button>
          ))}
        </div>
      </details>
      <fieldset className="swatches">
        <legend>{t('Velours', 'Velvet')}</legend>
        {VELVET_NAMES.map((name) => (
          <button type="button" key={name} aria-pressed={name === velvet} aria-label={VELVETS[name][language]} title={VELVETS[name][language]} onClick={() => change({ velvet: name })}>
            <i style={{ background: VELVETS[name].color }} />
          </button>
        ))}
      </fieldset>
      <fieldset className="swatches" disabled={keepsItsD20(set)}>
        <legend>{isWhole ? t('Couleur des dés', 'Colour of the dice') : t('Couleur du d20', 'Colour of the d20')}</legend>
        {DICE_COLORS.map((name) => {
          const label = name === 'own' ? t('D’origine', 'Original') : gemNames[name][language];
          return (
            <button type="button" key={name} aria-pressed={name === color} aria-label={label} title={label} onClick={() => change({ color: name })}>
              <i data-own={name === 'own' || undefined} style={{ background: swatchOf(name === 'own' ? 'set' : name, isWhole ? set : null) }} />
            </button>
          );
        })}
      </fieldset>
      <div className="size">
        <label htmlFor="dice-size">{t('Taille des dés', 'Dice size')}</label>
        <button type="button" onClick={() => change({ size: SIZE.initial })} title={t('Rétablir la taille par défaut', 'Reset dice size')} disabled={size === SIZE.initial}>{`${size} %`}</button>
        <input id="dice-size" type="range" min={SIZE.min} max={SIZE.max} step="5" value={size} aria-valuetext={`${size} %`} onChange={(event) => change({ size: event.target.valueAsNumber })} />
      </div>
      <fieldset className="sets">
        <legend>{t('Jeu de dés', 'Dice set')}</legend>
        {DICE_SETS.map(({ id, nameKey }, index) => (
          <button type="button" key={id} aria-pressed={id === set} onClick={() => change({ set: id })}>
            <span className="photo" style={{ '--row': `${(100 * index) / (DICE_SETS.length - 1)}%` } as CSSProperties} />
            {setNames[nameKey][language]}
          </button>
        ))}
      </fieldset>
    </>
  );
}

interface OptionsProps extends PanelProps {
  /** Not every browser gives the whole screen. */
  toggleFullscreen?: () => void;
}

export function Options({
  t, settings: { language, instant, effects }, change, toggleFullscreen,
}: OptionsProps) {
  return (
    <div className="options">
      <Choice label={t('Langue', 'Language')} value={language} options={[{ value: 'fr', label: 'Français' }, { value: 'en', label: 'English' }]} onPick={(next) => change({ language: next === 'en' ? 'en' : 'fr' })} />
      <Switch label={t('Résultats immédiats', 'Instant results')} hint={t('Sans voir rouler les dés.', 'Without watching the dice roll.')} checked={instant} onChange={(isOn) => change({ instant: isOn })} />
      <Switch label={t('Effets sur les critiques', 'Critical effects')} hint={t('Pour un 20 ou un 1 naturel.', 'For a natural 20 or a natural 1.')} checked={effects} disabled={instant} onChange={(isOn) => change({ effects: isOn })} />
      {toggleFullscreen && <button type="button" className="framed" onClick={toggleFullscreen}>{t('Plein écran', 'Fullscreen')}</button>}
    </div>
  );
}
