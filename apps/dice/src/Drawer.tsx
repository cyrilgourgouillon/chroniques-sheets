import {
  useLayoutEffect, useRef, type CSSProperties, type ReactNode,
} from 'react';
import {
  DICE_SETS, hasOneColor, keepsItsD20, swatchOf,
} from '@chroniques/dice-3d';
import { gemNames, setNames } from '@chroniques/dice-3d/names';
import { Icon } from './Icon';
import { DICE_COLORS, type Settings } from './storage';
import { SIZE } from './tray';
import { VELVET_NAMES, VELVETS } from './velvets';
import type { Translate } from './words';

interface DrawerProps {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}

/** Opens over the lid, never over the dice: what is chosen shows on them at once. */
export function Drawer({
  title, closeLabel, onClose, children,
}: DrawerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const drawer = dialog.current;
    drawer?.showModal();
    return () => drawer?.close();
  }, []);
  return (
    // Escape closes it as well. The rest of the page is out of reach meanwhile.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog ref={dialog} className="drawer" aria-label={title} onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="drawer-head">
        <strong>{title}</strong>
        <button type="button" aria-label={closeLabel} title={closeLabel} onClick={onClose}><Icon name="close" /></button>
      </div>
      <div className="drawer-body">{children}</div>
    </dialog>
  );
}

interface PanelProps {
  t: Translate;
  settings: Settings;
  change: (next: Partial<Settings>) => void;
}

export function Appearance({ t, settings, change }: PanelProps) {
  const {
    set, color, velvet, size, language,
  } = settings;
  const isWhole = hasOneColor(set);
  return (
    <>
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
      <label htmlFor="language">
        {t('Langue', 'Language')}
        <select id="language" value={language} onChange={(event) => change({ language: event.target.value === 'en' ? 'en' : 'fr' })}>
          <option value="fr">Français</option>
          <option value="en">English</option>
        </select>
      </label>
      <label htmlFor="instant">
        <span>
          {t('Résultats immédiats', 'Instant results')}
          <small>{t('Sans voir rouler les dés.', 'Without watching the dice roll.')}</small>
        </span>
        <input type="checkbox" id="instant" checked={instant} onChange={() => change({ instant: !instant })} />
      </label>
      <label htmlFor="effects">
        <span>
          {t('Effets sur les critiques', 'Critical effects')}
          <small>{t('Pour un 20 ou un 1 naturel.', 'For a natural 20 or a natural 1.')}</small>
        </span>
        <input type="checkbox" id="effects" disabled={instant} checked={effects} onChange={() => change({ effects: !effects })} />
      </label>
      {toggleFullscreen && <button type="button" onClick={toggleFullscreen}>{t('Plein écran', 'Fullscreen')}</button>}
    </div>
  );
}
