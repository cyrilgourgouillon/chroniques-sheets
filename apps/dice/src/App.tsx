import {
  useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties,
} from 'react';
import { performRoll, withReroll } from '@chroniques/dice-core';
import {
  downloadBlob, fileDate, prefersStillness, protectStorage, VELVET_LOGO_COLORS,
} from '@chroniques/common';
import type { ThrowGesture } from '@chroniques/dice-3d/interactive';
import type { DiceTable } from '@chroniques/dice-react';
import Logo from '@chroniques/ui/logo';
import { Drawer, Icon, type CommonIconName } from '@chroniques/ui/controls';
import { readBackup, restore, writeBackup } from './backup';
import { Controls } from './Controls';
import { Favorites, History } from './Lists';
import { Appearance, Options } from './Panels';
import {
  Preview, Throw, Tray, type Shot,
} from './Table';
import {
  isSameRoll, load, LONGEST_HISTORY, nameFavorite, putBack, readFavorites, readFormula, readHistory, readSettings, save, toggleFavorite, type Entry, type Favorite, type Formula, type Removed, type Settings,
} from './storage';
import { prepare, selection } from './tray';
import { VELVETS } from './velvets';
import { announce, type Translate } from './words';

type Panel = 'favorites' | 'history' | 'look' | 'settings';
const PANELS: readonly { id: Panel; icon: CommonIconName }[] = [
  { id: 'favorites', icon: 'star' }, { id: 'history', icon: 'history' }, { id: 'look', icon: 'palette' }, { id: 'settings', icon: 'settings' },
];

export default function App() {
  const [settings, configure] = useState(() => readSettings(load('settings'), prefersStillness()));
  const [formula, setFormula] = useState(() => readFormula(load('formula')));
  const [history, remember] = useState(() => readHistory(load('history')));
  const [favorites, setFavorites] = useState(() => readFavorites(load('favorites')));
  const [discarded, discard] = useState<Entry[]>([]);
  const [removed, setRemoved] = useState<Removed[]>([]);
  const [editing, setEditing] = useState(false);
  const [fresh, setFresh] = useState<number | null>(null);
  const [shot, show] = useState<Shot | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const lists = useRef<HTMLDivElement>(null);
  const {
    language, theme, set, color, velvet, instant, size,
  } = settings;
  const t: Translate = useCallback((fr, en) => (language === 'fr' ? fr : en), [language]);
  const titles: Record<Panel, string> = {
    favorites: t('Favoris', 'Favourites'), history: t('Derniers jets', 'Last rolls'), look: t('Apparence', 'Appearance'), settings: t('Réglages', 'Settings'),
  };
  const dice = useMemo(() => selection(formula.text, formula.mode), [formula.text, formula.mode]);
  const busy = shot?.phase === 'rolling';
  /** What lies on the velvet, from one roll to the next. */
  const velveted = useRef<DiceTable | null>(null);

  // The dice read their colour from the page, and the bar of the browser goes with that of the panel.
  useLayoutEffect(() => {
    Object.assign(document.body.dataset, { theme, set, color });
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.body).getPropertyValue('--toolbar-start').trim());
  }, [theme, set, color]);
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

  const launch = ({ text, mode }: Formula, gesture?: ThrowGesture) => {
    const request = prepare(text, mode);
    if (busy || !request) return;
    focused.current = document.activeElement;
    setPanel(null);
    setFormula({ text, mode });
    show({
      text, mode, settings, gesture, roll: performRoll(request), phase: 'rolling',
    });
  };
  const land = useCallback(() => show((last) => (last && last.phase !== 'landed' ? { ...last, phase: 'landed' } : last)), []);
  // Changing the animation callbacks would throw the dice a second time.
  const settled = useRef<Shot | null>(null);
  useEffect(() => { settled.current = shot?.phase === 'landed' ? shot : null; }, [shot]);
  const reroll = useCallback((index: number) => {
    const last = settled.current;
    if (last) {
      show({
        ...last, gesture: undefined, roll: withReroll(last.roll, index), phase: 'rolling',
      });
    }
  }, []);
  const relaunch = useRef(launch);
  relaunch.current = launch;
  const throwAgain = useCallback((gesture: ThrowGesture) => {
    const last = settled.current;
    if (last) relaunch.current(last, gesture);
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
  const known = favorites.find((favorite) => isSameRoll(favorite, formula));
  const letGo = (favorite: Favorite) => {
    setRemoved([...removed, { favorite, index: favorites.indexOf(favorite) }]);
    setFavorites(favorites.filter((other) => other !== favorite));
  };
  const bringBack = (last: Removed) => {
    setRemoved(removed.filter((other) => other !== last));
    setFavorites(putBack(favorites, last));
  };
  const finishEditing = () => {
    setEditing(false);
    setRemoved([]);
  };
  const keep = () => {
    if (known) {
      letGo(known);
      return;
    }
    // Let go by mistake, it comes back as it was.
    const before = removed.find(({ favorite }) => isSameRoll(favorite, formula));
    if (before) {
      bringBack(before);
      return;
    }
    const id = Date.now();
    const next = toggleFavorite(favorites, formula, id);
    setFavorites(next);
    if (next.length <= favorites.length) return;
    protectStorage();
    setFresh(id);
    setEditing(true);
    // The lists have no room of their own on a phone.
    if (!lists.current?.offsetParent) setPanel('favorites');
  };
  const saveBackup = () => {
    const now = new Date();
    downloadBlob(new Blob([writeBackup(favorites, now)], { type: 'application/json' }), `chroniques-dice-${fileDate(now)}.json`);
  };
  const restoreBackup = (text: string) => {
    const kept = readBackup(text);
    if (!kept) return null;
    const { favorites: next, added } = restore(favorites, kept);
    setFavorites(next);
    if (added) protectStorage();
    return added;
  };
  const closePanel = () => {
    setPanel(null);
    finishEditing();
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
      setEditing={(isOn) => (isOn ? setEditing(true) : finishEditing())}
      launch={launch}
      rename={(id, label) => setFavorites(nameFavorite(favorites, id, label))}
      remove={letGo}
      restore={removed.length ? () => bringBack(removed[removed.length - 1]) : undefined}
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
          <h1 className="bar-brand">
            <Logo colors={VELVET_LOGO_COLORS} />
            Chroniques Dice
          </h1>
          {/* The lists have their place further down. On a phone, everything opens from the bar at the bottom. */}
          <nav className="bar-actions">
            {PANELS.filter(({ id }) => id === 'look' || id === 'settings').map(({ id, icon }) => (
              <button type="button" className="bar-button" key={id} aria-haspopup="dialog" aria-label={titles[id]} title={titles[id]} disabled={busy} onClick={() => setPanel(id)}><Icon name={icon} /></button>
            ))}
          </nav>
        </header>
        <Controls t={t} {...formula} busy={busy} isFavorite={Boolean(known)} edit={edit} launch={() => launch(formula)} keep={keep} />
        <div className="lists" ref={lists}>
          {panel !== 'favorites' && favoriteList}
          {panel !== 'history' && historyList}
        </div>
        <nav className="tabs">
          {PANELS.map(({ id, icon }) => (
            <button type="button" key={id} aria-haspopup="dialog" title={titles[id]} disabled={busy} onClick={() => setPanel(id)}>
              <Icon name={icon} />
              <span>{titles[id]}</span>
            </button>
          ))}
        </nav>
      </div>
      <Tray label={t('Piste de dés', 'Dice tray')}>
        {!shot && !!dice.length && (
          <Preview dice={dice} set={set} color={color} size={size} instant={instant} language={language} table={velveted} launch={(gesture) => launch(formula, gesture)} label={`${t('Lancer', 'Roll')} ${formula.text}`} />
        )}
        {shot && <Throw shot={shot} t={t} table={velveted} onLand={land} onReroll={reroll} onThrow={throwAgain} />}
        {!shot && !dice.length && <p className="hint">{t('Choisissez vos dés, ou écrivez une formule', 'Choose dice, or type a formula')}</p>}
        {!shot && !!dice.length && !history.length && <p className="hint">{instant ? t('Touchez les dés pour les lancer', 'Tap the dice to roll them') : t('Touchez les dés, ou lancez-les d’un geste', 'Tap the dice, or throw them')}</p>}
        <div className="tray-tools">
          {document.fullscreenEnabled && <button type="button" aria-label={t('Plein écran', 'Fullscreen')} title={t('Plein écran', 'Fullscreen')} onClick={toggleFullscreen}><Icon name="expand" /></button>}
        </div>
      </Tray>
      <p className="visually-hidden" role="status">{shot?.phase === 'landed' ? announce(t, shot.roll) : ''}</p>
      {panel && (
        <Drawer side="left" title={titles[panel]} closeLabel={t('Fermer', 'Close')} onClose={closePanel}>
          {panel === 'favorites' && favoriteList}
          {panel === 'history' && historyList}
          {panel === 'look' && <Appearance t={t} settings={settings} change={change} />}
          {panel === 'settings' && <Options t={t} settings={settings} change={change} hasFavorites={favorites.length > 0} saveBackup={saveBackup} restoreBackup={restoreBackup} />}
        </Drawer>
      )}
    </main>
  );
}
