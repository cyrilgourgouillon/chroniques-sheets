import { useState, type CSSProperties } from 'react';
import {
  DICE_SETS, hasOneColor, keepsItsD20, swatchOf,
} from '@chroniques/dice-3d';
import { gemNames, setNames } from '@chroniques/dice-3d/names';
import {
  Choice, Family, FileButton, Switch, ThemePicker,
} from '@chroniques/ui/controls';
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
      <ThemePicker label={t('Thème', 'Theme')} language={language} value={theme} onPick={(next) => change({ theme: next })} />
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
  hasFavorites: boolean;
  saveBackup: () => void;
  /** Says how many favourites came back, or null when the file is not a backup. */
  restoreBackup: (text: string) => number | null;
}

export function Options({
  t, settings: { language, instant, effects }, change, hasFavorites, saveBackup, restoreBackup,
}: OptionsProps) {
  const [said, say] = useState<{ words: string; isError?: boolean }>({ words: '' });
  const bringBack = (text: string) => {
    const added = restoreBackup(text);
    if (added === null) say({ words: t('Ce fichier n’est pas une sauvegarde de Dice.', 'This file is not a backup of Dice.'), isError: true });
    else say({ words: added ? t(`Favoris de retour : ${added}.`, `Favourites back: ${added}.`) : t('Tous ces favoris sont déjà là.', 'All of these favourites are here already.') });
  };
  return (
    <div className="options">
      <Choice label={t('Langue', 'Language')} value={language} options={[{ value: 'fr', label: 'Français' }, { value: 'en', label: 'English' }]} onPick={(next) => change({ language: next === 'en' ? 'en' : 'fr' })} />
      <Switch label={t('Résultats immédiats', 'Instant results')} hint={t('Sans voir rouler les dés.', 'Without watching the dice roll.')} checked={instant} onChange={(isOn) => change({ instant: isOn })} />
      <Switch label={t('Effets sur les critiques', 'Critical effects')} hint={t('Pour un 20 ou un 1 naturel.', 'For a natural 20 or a natural 1.')} checked={effects} disabled={instant} onChange={(isOn) => change({ effects: isOn })} />
      <section>
        <h3>{t('Sauvegarde des favoris', 'Backup of the favourites')}</h3>
        <p>{t('Ils ne sont que dans ce navigateur. Un fichier les ramène tous.', 'They are only in this browser. A file brings them all back.')}</p>
        <div className="backup">
          <button type="button" className="framed" disabled={!hasFavorites} onClick={saveBackup}>{t('Sauvegarder', 'Save')}</button>
          <FileButton label={t('Restaurer', 'Restore')} onRead={bringBack} />
        </div>
        <p className="hint" role="status" data-error={said.isError}>{said.words}</p>
      </section>
      <section>
        <h3>{t('Les autres applications', 'The other applications')}</h3>
        <Family language={language} root={`${import.meta.env.BASE_URL}../`} members={['sheets', 'portraits']} />
      </section>
    </div>
  );
}
