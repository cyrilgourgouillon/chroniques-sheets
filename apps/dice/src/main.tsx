import {
  useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import { createRoot } from 'react-dom/client';
import {
  performRoll, withReroll, type Roll, type RolledDice, type RolledDie, type RollMode,
} from '@chroniques/dice-core';
import { DICE_SETS, diceSetNamed } from '@chroniques/dice-3d';
import { setNames } from '@chroniques/dice-3d/names';
import { RollCard, RollLine } from '@chroniques/dice-react';
import Logo from '@chroniques/dice-react/logo';
import '@chroniques/dice-react/tokens.css';
import '@chroniques/dice-react/shapes.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/marcellus/latin-400.css';
import {
  Box, Picker, VELVETS,
} from './Box';
import {
  Controls, Icon, modes, type Translate,
} from './Controls';
import {
  dieLabels, Preview, Sample, Throw, type Settings,
} from './Table';
import {
  prepare, readSize, selection, SIZE,
} from './tray';
import './style.css';
import '@chroniques/dice-react/results.css';

type Panel = 'box' | 'history' | 'settings' | 'sets';
interface Formula { text: string; mode: RollMode }
type Detail = Pick<RolledDice, 'dice' | 'modifier'>;
interface Entry extends Formula {
  time: number;
  total: number;
  detail?: Detail;
}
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
    velvet: typeof saved?.velvet === 'string' && Object.hasOwn(VELVETS, saved.velvet) ? saved.velvet : 'emerald',
    language: saved?.language === 'en' ? 'en' : 'fr',
    set: DICE_SETS.find(({ id }) => id === saved?.set)?.id ?? 'gems',
    size: readSize(saved?.size),
    manual: saved?.manual === true,
    instant: typeof saved?.instant === 'boolean' ? saved.instant : window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    effects: saved?.effects !== false,
  };
}

// The first history format stored only the formula and total. Never roll again to fill in a gap.
function readDetail(detail?: Detail) {
  if (!detail || !Number.isFinite(detail.modifier) || !Array.isArray(detail.dice)) return undefined;
  const valid = detail.dice.every((die: RolledDie) => Number.isInteger(die?.sides) && Number.isInteger(die.value)
    && typeof die.dropped === 'boolean' && (die.former === undefined || (Array.isArray(die.former) && die.former.every(Number.isInteger))));
  return valid ? detail : undefined;
}

function recent(): Entry[] {
  const list = load('history');
  return Array.isArray(list) ? list.filter((item) => Number.isFinite(item?.time) && Number.isFinite(item.total)
    && typeof item.text === 'string' && ['normal', 'avantage', 'desavantage'].includes(item.mode)
    && prepare(item.text, item.mode)).slice(0, 30).map((item: Entry) => ({ ...item, detail: readDetail(item.detail) })) : [];
}

function App() {
  const [settings, configure] = useState(preferences);
  const [history, remember] = useState(recent);
  const [formula, setFormula] = useState<Formula>({ text: 'd20', mode: 'normal' });
  const [shot, show] = useState<Shot | null>(null);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [panel, selectPanel] = useState<Panel>('history');
  const dialog = useRef<HTMLDialogElement>(null);
  const { language, set, instant } = settings;
  const t: Translate = (fr, en) => (language === 'fr' ? fr : en);
  const titles = {
    box: t('Velours', 'Velvet'), history: t('Historique', 'History'), settings: t('Réglages', 'Settings'), sets: t('Collection de dés', 'Dice collection'),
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
      text: shot.text,
      mode: shot.mode,
      total: shot.roll.total,
      time: Date.now(),
      detail: { dice: shot.roll.dice, modifier: shot.roll.modifier },
    };
    remember((items) => [entry, ...items].slice(0, 30));
  }, [shot]);

  const launch = ({ text, mode }: Formula) => {
    const request = prepare(text, mode);
    if (busy || !request) return;
    setAppearanceOpen(false);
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
  const resizeDice = (size: number) => {
    show(null);
    configure({ ...settings, size: readSize(size) });
  };
  const fullscreen = () => {
    const action = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    action.catch(() => { /* The host can forbid fullscreen. */ });
  };

  return (
    <>
      <main>
        <div className="sidebar">
          <header className="app-header">
            <h1>
              <Logo />
              Chroniques Dice
            </h1>
            <button
              type="button"
              className="appearance-toggle"
              title={t('Apparence', 'Appearance')}
              aria-controls="appearance"
              aria-expanded={appearanceOpen}
              onClick={() => setAppearanceOpen(!appearanceOpen)}
            >
              <Icon name="palette" />
            </button>
            <button type="button" onClick={() => open('history')} aria-label={titles.history} title={titles.history}>
              <Icon name="history" />
              <span>{titles.history}</span>
            </button>
            {document.fullscreenEnabled && <button type="button" onClick={fullscreen} title={t('Plein écran', 'Fullscreen')}><Icon name="expand" /></button>}
            <button type="button" onClick={() => open('settings')} title={titles.settings}><Icon name="settings" /></button>
          </header>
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
          <div className="status" role="status">
            {!shot && (
              <span className="tip">
                {dice.length ? (
                  <>
                    <span className="mouse-tip">{t('Cliquez sur les dés pour lancer', 'Click the dice to roll')}</span>
                    <span className="touch-tip">{t('Touchez les dés pour lancer', 'Tap the dice to roll')}</span>
                  </>
                ) : t('Choisissez vos dés ou saisissez une formule', 'Choose dice or enter a formula')}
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
              <RollCard
                roll={shot.roll}
                set={shot.settings.set}
                note={shot.mode !== 'normal' ? modes(t)[shot.mode] : undefined}
                criticalTitle={shot.roll.critical === 'reussite' ? t('Coup critique', 'Critical hit') : t('Échec critique', 'Critical failure')}
                pick={{
                  onReroll: reroll,
                  label: (sides, value) => dieLabels[language]('rerollThisDie', { sides, value }),
                }}
              />
            )}
          </div>
          <section id="appearance" className="tools" data-expanded={appearanceOpen}>
            <h2>{t('Apparence', 'Appearance')}</h2>
            <div className="choices">
              <button type="button" className="collection" onClick={() => open('sets')} disabled={busy} title={titles.sets}>
                <Sample set={set} />
                <span>{setNames[diceSetNamed(set).nameKey][language]}</span>
                <Icon name="down" />
              </button>
              <button type="button" className="collection" disabled={busy} onClick={() => open('box')} title={titles.box}>
                <i className="swatch" style={{ backgroundColor: VELVETS[settings.velvet].color }} />
                <span>{VELVETS[settings.velvet][language]}</span>
                <Icon name="down" />
              </button>
            </div>
            <div className="size">
              <label htmlFor="dice-size">{t('Taille des dés', 'Dice size')}</label>
              <input
                id="dice-size"
                type="range"
                min={SIZE.min}
                max={SIZE.max}
                step="5"
                value={settings.size}
                aria-valuetext={`${settings.size} %`}
                disabled={busy}
                onChange={(event) => resizeDice(event.target.valueAsNumber)}
              />
              <button
                type="button"
                onClick={() => resizeDice(SIZE.initial)}
                title={t('Rétablir la taille par défaut', 'Reset dice size')}
                disabled={busy || settings.size === SIZE.initial}
              >
                {settings.size}
                %
              </button>
            </div>
          </section>
        </div>
        <section className="table" aria-label={t('Piste de dés', 'Dice tray')}>
          <div className="stage">
            <Box velvet={settings.velvet}>
              {!shot && !!dice.length && (
                <Preview dice={dice} settings={settings} launch={() => launch(formula)} label={`${t('Lancer', 'Roll')} ${formula.text}`} />
              )}
              {shot && <Throw roll={shot.roll} settings={shot.settings} onLand={land} onGrab={grab} onReroll={reroll} />}
            </Box>
          </div>
        </section>
      </main>
      <dialog ref={dialog} aria-label={titles[panel]}>
        <div className="heading">
          <h2>{titles[panel]}</h2>
          <button type="button" aria-label={t('Fermer', 'Close')} onClick={() => dialog.current?.close()}><Icon name="close" /></button>
        </div>
        {panel === 'box' && (
          <Picker
            velvet={settings.velvet}
            t={t}
            change={(velvet) => {
              configure({ ...settings, velvet });
              dialog.current?.close();
            }}
          />
        )}
        {panel === 'history' && (
          <div className="log">
            {!history.length && <p>{t('Aucun lancer pour le moment.', 'No rolls yet.')}</p>}
            {history.map((entry) => (
              <button type="button" key={entry.time} title={t('Relancer cette formule', 'Roll again')} disabled={busy} onClick={() => { dialog.current?.close(); launch(entry); }}>
                <time>{new Date(entry.time).toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' })}</time>
                <RollLine
                  label={entry.text}
                  note={entry.mode !== 'normal' ? modes(t)[entry.mode] : undefined}
                  total={entry.total}
                  detail={entry.detail}
                />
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
