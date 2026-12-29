import {
  useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties,
} from 'react';
import { performRoll, withReroll } from '@chroniques/dice-core';
import { prefersStillness } from '@chroniques/common';
import Logo from '@chroniques/dice-react/logo';
import { Controls } from './Controls';
import { Appearance, Drawer, Options } from './Drawer';
import { Icon, type IconName } from './Icon';
import { Favorites, History } from './Lists';
import {
  Preview, Throw, Tray, type Shot,
} from './Table';
import {
  isSameRoll, load, LONGEST_HISTORY, nameFavorite, readFavorites, readFormula, readHistory, readSettings, save, toggleFavorite, type Entry, type Formula, type Settings,
} from './storage';
import { prepare, selection } from './tray';
import { VELVETS } from './velvets';
import { announce, type Translate } from './words';

type Panel = 'favorites' | 'history' | 'look' | 'settings';
const PANELS: readonly { id: Panel; icon: IconName }[] = [
  { id: 'favorites', icon: 'star' }, { id: 'history', icon: 'history' }, { id: 'look', icon: 'palette' }, { id: 'settings', icon: 'settings' },
];

export default function App() {
  const [settings, configure] = useState(() => readSettings(load('settings'), prefersStillness()));
  const [formula, setFormula] = useState(() => readFormula(load('formula')));
  const [history, remember] = useState(() => readHistory(load('history')));
  const [favorites, setFavorites] = useState(() => readFavorites(load('favorites')));
  const [discarded, discard] = useState<Entry[]>([]);
  const [editing, setEditing] = useState(false);
  const [fresh, setFresh] = useState<number | null>(null);
  const [shot, show] = useState<Shot | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const lists = useRef<HTMLDivElement>(null);
  const {
    language, set, color, velvet, instant, size,
  } = settings;
  const t: Translate = useCallback((fr, en) => (language === 'fr' ? fr : en), [language]);
  const titles: Record<Panel, string> = {
    favorites: t('Favoris', 'Favourites'), history: t('Derniers jets', 'Last rolls'), look: t('Apparence', 'Appearance'), settings: t('Réglages', 'Settings'),
  };
  const dice = useMemo(() => selection(formula.text, formula.mode), [formula.text, formula.mode]);
  const busy = !!shot && shot.phase !== 'landed';
  const manual = settings.manual && !instant;

  // The dice read their colour from the page.
  useLayoutEffect(() => { Object.assign(document.body.dataset, { set, color }); }, [set, color]);
  useEffect(() => {
    document.documentElement.lang = language;
    save('settings', settings);
  }, [settings, language]);
  useEffect(() => { if (prepare(formula.text, formula.mode)) save('formula', formula); }, [formula]);
  useEffect(() => save('history', history), [history]);
  useEffect(() => save('favorites', favorites), [favorites]);
  useEffect(() => {
    if (shot?.phase !== 'landed') return;
    const entry: Entry = {
      text: shot.text, mode: shot.mode, total: shot.roll.total, time: Date.now(), detail: { dice: shot.roll.dice, modifier: shot.roll.modifier },
    };
    remember((entries) => [entry, ...entries].slice(0, LONGEST_HISTORY));
    discard([]);
  }, [shot]);

  // The controls are off while the dice roll, and what is off loses the focus: the keyboard goes back where it was.
  const focused = useRef<Element | null>(null);
  useEffect(() => {
    if (busy) return;
    const { current } = focused;
    focused.current = null;
    // On a phone, the formula would bring its keyboard back over the result.
    if (document.activeElement !== document.body || window.matchMedia('(pointer: coarse)').matches) return;
    if (current instanceof HTMLElement) current.focus({ preventScroll: true });
  }, [busy]);

  const launch = ({ text, mode }: Formula) => {
    const request = prepare(text, mode);
    if (busy || !request) return;
    focused.current = document.activeElement;
    setPanel(null);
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

  const edit = (next: Formula) => {
    show(null);
    setFormula(next);
  };
  const change = (next: Partial<Settings>) => {
    // Other dice, or another size: those of the next roll come back to be seen.
    if ('set' in next || 'color' in next || 'size' in next) show(null);
    configure({ ...settings, ...next });
  };
  const isFavorite = favorites.some((favorite) => isSameRoll(favorite, formula));
  const keep = () => {
    const id = Date.now();
    const next = toggleFavorite(favorites, formula, id);
    setFavorites(next);
    if (next.length <= favorites.length) return;
    setFresh(id);
    setEditing(true);
    // The lists have no room of their own on a phone.
    if (!lists.current?.offsetParent) setPanel('favorites');
  };
  const closePanel = () => {
    setPanel(null);
    setEditing(false);
  };
  const toggleFullscreen = () => {
    const action = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    action.catch(() => { /* The host can forbid fullscreen. */ });
  };

  const favoriteList = (
    <Favorites
      t={t}
      favorites={favorites}
      busy={busy}
      isEditing={editing}
      fresh={fresh}
      setEditing={setEditing}
      launch={launch}
      rename={(id, label) => setFavorites(nameFavorite(favorites, id, label))}
      remove={(favorite) => setFavorites(favorites.filter((other) => other !== favorite))}
    />
  );
  const historyList = (
    <History
      t={t}
      language={language}
      entries={history}
      busy={busy}
      canRestore={discarded.length > 0 && !history.length}
      launch={launch}
      clear={() => {
        discard(history);
        remember([]);
      }}
      restore={() => {
        remember(discarded);
        discard([]);
      }}
    />
  );

  return (
    <main className="box" style={{ '--velvet': VELVETS[velvet].color } as CSSProperties}>
      <div className="panel">
        <header className="bar">
          <h1>
            <Logo />
            Chroniques Dice
          </h1>
          <nav>
            {PANELS.map(({ id, icon }) => (
              <button type="button" key={id} data-panel={id} aria-haspopup="dialog" title={titles[id]} disabled={busy} onClick={() => setPanel(id)}>
                <Icon name={icon} />
                <span>{titles[id]}</span>
              </button>
            ))}
          </nav>
        </header>
        <Controls t={t} {...formula} busy={busy} isFavorite={isFavorite} edit={edit} launch={() => launch(formula)} keep={keep} />
        <div className="lists" ref={lists}>
          {panel !== 'favorites' && favoriteList}
          {panel !== 'history' && historyList}
        </div>
      </div>
      <Tray label={t('Piste de dés', 'Dice tray')}>
        {!shot && !!dice.length && (
          <Preview dice={dice} set={set} color={color} size={size} instant={instant} launch={() => launch(formula)} label={`${t('Lancer', 'Roll')} ${formula.text}`} />
        )}
        {shot && <Throw shot={shot} t={t} onLand={land} onGrab={grab} onReroll={reroll} />}
        {!shot && !dice.length && <p className="hint">{t('Choisissez vos dés, ou écrivez une formule', 'Choose dice, or type a formula')}</p>}
        {!shot && !!dice.length && !history.length && <p className="hint">{t('Touchez les dés pour les lancer', 'Tap the dice to roll them')}</p>}
        {shot?.phase === 'ready' && (
          <p className="hint">
            {t('Faites glisser un dé', 'Drag a die')}
            <button type="button" onClick={() => show(null)}>{t('Annuler', 'Cancel')}</button>
          </p>
        )}
        <div className="tray-tools">
          {!instant && <button type="button" disabled={busy} aria-pressed={manual} aria-label={t('Lancer à la main', 'Throw by hand')} title={t('Lancer à la main', 'Throw by hand')} onClick={() => configure({ ...settings, manual: !settings.manual })}><Icon name="hand" /></button>}
          {document.fullscreenEnabled && <button type="button" aria-label={t('Plein écran', 'Fullscreen')} title={t('Plein écran', 'Fullscreen')} onClick={toggleFullscreen}><Icon name="expand" /></button>}
        </div>
      </Tray>
      <p className="unseen" role="status">{shot?.phase === 'landed' ? announce(t, shot.roll) : ''}</p>
      {panel && (
        <Drawer title={titles[panel]} closeLabel={t('Fermer', 'Close')} onClose={closePanel}>
          {panel === 'favorites' && favoriteList}
          {panel === 'history' && historyList}
          {panel === 'look' && <Appearance t={t} settings={settings} change={change} />}
          {panel === 'settings' && <Options t={t} settings={settings} change={change} />}
        </Drawer>
      )}
    </main>
  );
}
