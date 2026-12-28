import {
  useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { createRoot } from 'react-dom/client';
import {
  performRoll, withReroll, type Roll, type RollMode,
} from '@chroniques/dice-core';
import { DICE_SETS, diceSetNamed } from '@chroniques/dice-3d';
import { setNames } from '@chroniques/dice-3d/names';
import Logo from '@chroniques/dice-react/logo';
import '@chroniques/dice-react/tokens.css';
import '@chroniques/dice-react/shapes.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/marcellus/latin-400.css';
import {
  Box, Picker, Swatch, VELVETS,
} from './Box';
import {
  Controls, Icon, modes, type Translate,
} from './Controls';
import {
  Preview, Sample, Throw, type Settings,
} from './Table';
import {
  prepare, readSize, selection, SIZE,
} from './tray';
import './style.css';

type Panel = 'box' | 'history' | 'settings' | 'sets';
interface Formula { text: string; mode: RollMode }
interface Entry extends Formula { time: number; total: number }
interface Shot extends Formula {
  roll: Roll;
  settings: Settings;
  phase: 'ready' | 'rolling' | 'landed';
}

function load(key: string) {
  try {
    return JSON.parse(localStorage.getItem(`chroniques-dice.${key}`) ?? 'null');
  } catch { return null; }
}
function save(key: string, value: unknown) {
  try { localStorage.setItem(`chroniques-dice.${key}`, JSON.stringify(value)); } catch { /* Private storage may be disabled. */ }
}
function preferences(): Settings {
  const saved = load('settings');
  return {
    shape: saved?.shape === 'rectangle' ? 'rectangle' : 'hexagon',
    velvet: typeof saved?.velvet === 'string' && Object.hasOwn(VELVETS, saved.velvet) ? saved.velvet : 'emerald',
    language: saved?.language === 'en' ? 'en' : 'fr',
    set: DICE_SETS.find(({ id }) => id === saved?.set)?.id ?? 'gems',
    size: readSize(saved?.size),
    manual: saved?.manual === true,
    instant: typeof saved?.instant === 'boolean' ? saved.instant : window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    effects: saved?.effects !== false,
  };
}
function recent(): Entry[] {
  const list = load('history');
  return Array.isArray(list) ? list.filter((item) => Number.isFinite(item?.time) && Number.isFinite(item.total)
    && typeof item.text === 'string' && ['normal', 'avantage', 'desavantage'].includes(item.mode)
    && prepare(item.text, item.mode)).slice(0, 30) : [];
}

function App() {
  const [settings, configure] = useState(preferences);
  const [history, remember] = useState(recent);
  const [formula, setFormula] = useState<Formula>({ text: 'd20', mode: 'normal' });
  const [shot, show] = useState<Shot | null>(null);
  const [panel, selectPanel] = useState<Panel>('history');
  const dialog = useRef<HTMLDialogElement>(null);
  const { language, set, instant } = settings;
  const t: Translate = (fr, en) => (language === 'fr' ? fr : en);
  const titles = {
    box: t('Boîte à dés', 'Dice box'), history: t('Historique', 'History'), settings: t('Réglages', 'Settings'), sets: t('Collection de dés', 'Dice collection'),
  };
  const dice = useMemo(() => selection(formula.text, formula.mode), [formula.text, formula.mode]);
  const busy = !!shot && shot.phase !== 'landed';
  const manual = settings.manual && !instant;
  const open = (next: Panel) => {
    selectPanel(next);
    dialog.current?.showModal();
  };
  useEffect(() => {
    document.documentElement.lang = language;
    save('settings', settings);
  }, [settings, language]);
  useEffect(() => save('history', history), [history]);
  useEffect(() => {
    if (shot?.phase !== 'landed') return;
    const entry = {
      text: shot.text, mode: shot.mode, total: shot.roll.total, time: Date.now(),
    };
    remember((items) => [entry, ...items].slice(0, 30));
  }, [shot]);

  const launch = ({ text, mode }: Formula) => {
    const request = prepare(text, mode);
    if (busy || !request) return;
    setFormula({ text, mode });
    show({
      text, mode, settings, roll: performRoll(request), phase: manual ? 'ready' : 'rolling',
    });
  };
  const grab = useCallback(() => show((last) => (last && last.phase === 'ready' ? { ...last, phase: 'rolling' } : last)), []);
  const land = useCallback(() => show((last) => (last && last.phase !== 'landed' ? { ...last, phase: 'landed' } : last)), []);
  // Changing the animation callbacks would throw the dice a second time.
  const settled = useRef<Shot | null>(null);
  useEffect(() => { settled.current = shot?.phase === 'landed' ? shot : null; }, [shot]);
  const reroll = useCallback((index: number) => {
    const last = settled.current;
    if (last) show({ ...last, roll: withReroll(last.roll, index), phase: 'rolling' });
  }, []);
  const fullscreen = () => {
    const action = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    action.catch(() => { /* The host can forbid fullscreen. */ });
  };

  return (
    <>
      <header>
        <h1>
          <Logo />
          Chroniques Dice
        </h1>
        <button type="button" onClick={() => open('history')} aria-label={titles.history}>
          <Icon name="history" />
          <span>{titles.history}</span>
        </button>
        {document.fullscreenEnabled && <button type="button" onClick={fullscreen} title={t('Plein écran', 'Fullscreen')}><Icon name="expand" /></button>}
        <button type="button" onClick={() => open('settings')} title={titles.settings}><Icon name="settings" /></button>
      </header>
      <main>
        <div className="tools panel">
          <h2>{t('Dés et boîte', 'Dice and box')}</h2>
          <div className="choices">
            <button type="button" className="collection" onClick={() => open('sets')} disabled={busy} title={titles.sets}>
              <Sample set={set} />
              {setNames[diceSetNamed(set).nameKey][language]}
              <Icon name="down" />
            </button>
            <button type="button" className="collection box-trigger" disabled={busy} onClick={() => open('box')} aria-label={titles.box} title={titles.box}>
              <Swatch shape={settings.shape} velvet={settings.velvet} />
              <span>{t('Boîte', 'Box')}</span>
              <Icon name="down" />
            </button>
          </div>
          <label className="size" htmlFor="dice-size">
            <span>{t('Taille des dés', 'Dice size')}</span>
            <input
              id="dice-size"
              type="range"
              min={SIZE.min}
              max={SIZE.max}
              step="5"
              value={settings.size}
              disabled={busy}
              onChange={(event) => {
                show(null);
                configure({ ...settings, size: readSize(event.target.valueAsNumber) });
              }}
            />
            <b>
              {settings.size}
              %
            </b>
          </label>
        </div>
        <section className="table" aria-label={t('Piste de dés', 'Dice tray')}>
          <div className="stage">
            <Box shape={settings.shape} velvet={settings.velvet}>
              {!shot && !!dice.length && (
                <Preview dice={dice} settings={settings} launch={() => launch(formula)} label={`${t('Lancer', 'Roll')} ${formula.text}`} />
              )}
              {shot && <Throw roll={shot.roll} settings={shot.settings} onLand={land} onGrab={grab} onReroll={reroll} />}
            </Box>
          </div>
          <div className="status" role="status">
            {!shot && (
              <span className="tip">
                {dice.length ? t('Cliquez sur les dés ou appuyez sur Espace', 'Click the dice or press Space') : t('Choisissez vos dés ou saisissez une formule', 'Choose dice or enter a formula')}
              </span>
            )}
            {shot?.phase === 'ready' && (
              <button type="button" onClick={() => show(null)}>
                {t('Glissez un dé ou annulez', 'Drag a die or cancel')}
                <Icon name="close" />
              </button>
            )}
            {shot?.phase === 'rolling' && <span>{t('Lancer en cours…', 'Rolling…')}</span>}
            {shot?.phase === 'landed' && (
              <div className="result">
                <strong>{shot.roll.total}</strong>
                <div>
                  <span>
                    {shot.text}
                    {shot.mode !== 'normal' && ` · ${modes(t)[shot.mode]}`}
                  </span>
                  <div className="values">
                    {shot.roll.dice.map(({ value, dropped, sides }, index) => (
                      <button type="button" key={index} title={`${t('Relancer', 'Reroll')} d${sides}`} data-dropped={dropped} onClick={() => reroll(index)}>{value}</button>
                    ))}
                    {!!shot.roll.modifier && (
                      <span>
                        {shot.roll.modifier > 0 && '+'}
                        {shot.roll.modifier}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
        <Controls t={t} {...formula} edit={(text, mode) => { show(null); setFormula({ text, mode }); }} busy={busy} launch={() => launch(formula)}>
          {!instant && (
            <div className="switch">
              <button type="button" disabled={busy} aria-pressed={!manual} onClick={() => configure({ ...settings, manual: false })}>
                <Icon name="bolt" />
                Auto
              </button>
              <button type="button" disabled={busy} aria-pressed={manual} onClick={() => configure({ ...settings, manual: true })}>
                <Icon name="hand" />
                {t('Manuel', 'Manual')}
              </button>
            </div>
          )}
        </Controls>
      </main>
      <dialog ref={dialog} aria-label={titles[panel]}>
        <div className="heading">
          <h2>{titles[panel]}</h2>
          <button type="button" aria-label={t('Fermer', 'Close')} onClick={() => dialog.current?.close()}><Icon name="close" /></button>
        </div>
        {panel === 'box' && (
          <Picker
            {...settings}
            t={t}
            change={(style) => {
              if (style.shape !== settings.shape) show(null);
              configure({ ...settings, ...style });
            }}
          />
        )}
        {panel === 'history' && (
          <div className="log">
            {!history.length && <p>{t('Aucun lancer pour le moment.', 'No rolls yet.')}</p>}
            {history.map((entry) => (
              <button type="button" key={entry.time} title={t('Relancer cette formule', 'Roll again')} disabled={busy} onClick={() => { dialog.current?.close(); launch(entry); }}>
                <time>{new Date(entry.time).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' })}</time>
                {entry.text}
                {entry.mode !== 'normal' && ` · ${modes(t)[entry.mode]}`}
                <strong>{entry.total}</strong>
                <Icon name="replay" />
              </button>
            ))}
            {!!history.length && <button type="button" onClick={() => remember([])}>{t('Vider l’historique', 'Clear history')}</button>}
          </div>
        )}
        {panel === 'sets' && (
          <div className="sets">
            {DICE_SETS.map(({ id, nameKey }) => (
              <button type="button" key={id} aria-pressed={id === set} onClick={() => { configure({ ...settings, set: id }); show(null); dialog.current?.close(); }}>
                <Sample set={id} />
                {setNames[nameKey][language]}
              </button>
            ))}
          </div>
        )}
        {panel === 'settings' && (
          <div className="options">
            <label htmlFor="language">
              {t('Langue', 'Language')}
              <select id="language" value={language} onChange={(event) => configure({ ...settings, language: event.target.value === 'fr' ? 'fr' : 'en' })}>
                <option value="fr">Français</option>
                <option value="en">English</option>
              </select>
            </label>
            <label htmlFor="instant">
              {t('Résultats immédiats', 'Instant results')}
              <input type="checkbox" id="instant" checked={instant} onChange={() => configure({ ...settings, instant: !instant })} />
            </label>
            <label htmlFor="effects">
              {t('Effets sur les critiques', 'Critical effects')}
              <input type="checkbox" id="effects" disabled={instant} checked={settings.effects} onChange={() => configure({ ...settings, effects: !settings.effects })} />
            </label>
          </div>
        )}
      </dialog>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
