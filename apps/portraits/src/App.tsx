import {
  useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState,
} from 'react';
import {
  downloadBlob, fileDate, PORTRAIT_LOGO_COLORS, protectStorage,
} from '@chroniques/common';
import { Drawer, Icon } from '@chroniques/ui/controls';
import Logo from '@chroniques/ui/logo';
import {
  drawAlike, drawGroup, drawGuest, GROUP, introduced, type Guest,
} from '@chroniques/portrait/crowd';
import { PART_FIELDS, type Part } from '@chroniques/portrait/editor';
import { Bring } from './Bring';
import {
  asideTitles, Crowd, Filters, Kept, type Aside,
} from './Crowd';
import { Options } from './Options';
import {
  calledBy, settle, type Id, type Somebody,
} from './people';
import { PersonPanel } from './Person';
import {
  isKept, keep, letGo, readBackup, readShelf, renameFolder, restore, update, writeBackup, type Shelf,
} from './shelf';
import {
  hang, load, readDraws, readSettings, save, updateIn, type Draws, type Settings,
} from './storage';
import { Take } from './Take';
import { Wall } from './Wall';
import { translateIn } from './words';

const LONGEST_PAST = 60;

/** The workshop opens on somebody: a wall is never empty. */
function readFirstDraws(settings: Settings): Draws {
  const draws = readDraws(load('draws'));
  return draws.groups.length ? draws : hang(draws, drawGroup({ language: settings.language }).map(settle));
}

type Window = { kind: 'take'; people: readonly Somebody[] } | { kind: Aside };

export default function App() {
  const [settings, configure] = useState(() => readSettings(load('settings')));
  const [draws, setDraws] = useState(() => readFirstDraws(settings));
  const [stored, setShelf] = useState(() => readShelf(load('shelf')));
  const [chosen, choose] = useState<Id | null>(null);
  /** What the one that was chosen looked like before each change. */
  const [past, setPast] = useState<readonly Somebody[]>([]);
  const [opened, open] = useState<Window | null>(null);
  const [isFull, setFull] = useState(false);
  const { theme, language } = settings;
  const t = useMemo(() => translateIn(language), [language]);
  const group = useMemo(() => draws.groups[draws.at] ?? [], [draws.groups, draws.at]);
  // Their trade and their species are said in the language of today, whenever they were drawn.
  const shelf = useMemo(() => ({ ...stored, people: stored.people.map((kept) => ({ ...kept, ...introduced(kept, language) })) }), [stored, language]);
  // Whoever is kept is told by the shelf: they may have changed since their group was drawn.
  const onWall = useMemo(() => group.map((drawn) => shelf.people.find(({ id }) => id === drawn.id) ?? { ...drawn, ...introduced(drawn, language) }), [group, shelf.people, language]);
  const one = (chosen && (shelf.people.find(({ id }) => id === chosen) ?? onWall.find(({ id }) => id === chosen))) || null;

  useLayoutEffect(() => {
    document.body.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.body).getPropertyValue('--toolbar-start').trim());
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = language;
    save('settings', settings);
  }, [settings, language]);
  useEffect(() => { save('draws', draws); }, [draws]);
  useEffect(() => { setFull(!save('shelf', stored)); }, [stored]);

  const panel = useRef<HTMLDivElement>(null);
  /** Where the keyboard goes back to. */
  const left = useRef<Id | null>(null);
  const turn = (next: Id | null) => {
    if (!next) left.current = chosen;
    choose(next);
    setPast([]);
  };
  useEffect(() => {
    // What was pressed is gone, and the focus with it. A finger needs none.
    if (document.activeElement !== document.body || window.matchMedia('(pointer: coarse)').matches) return;
    const target = chosen ? panel.current?.querySelector<HTMLElement>('.bar-button') : document.querySelector<HTMLElement>(`[data-person="${left.current}"]`);
    target?.focus({ preventScroll: true });
  }, [chosen]);
  useEffect(() => {
    if (!chosen || opened) return undefined;
    const leave = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      left.current = chosen;
      choose(null);
      setPast([]);
    };
    window.addEventListener('keydown', leave);
    return () => window.removeEventListener('keydown', leave);
  }, [chosen, opened]);

  const write = (next: Somebody) => {
    setDraws((before) => updateIn(before, next));
    setShelf((before) => update(before, next));
  };
  const change = (more: Partial<Somebody>) => {
    if (!one) return;
    setPast([...past, one].slice(-LONGEST_PAST));
    const next = { ...one, ...more };
    const [hasOtherGender, hasOtherRace] = ['avatar_gender', 'avatar_race'].map((field) => next.fields[field] !== one.fields[field]);
    // The words follow. Those of somebody's own would be wrong for another species.
    if (hasOtherRace) next.fields = { ...next.fields, espece: '' };
    write(hasOtherGender || hasOtherRace ? { ...next, ...introduced(next, language) } : next);
  };
  const rename = (name: string) => {
    if (one) write({ ...one, fields: { ...one.fields, nom_personnage: name } });
  };
  /** The name was not part of the changes: it stays as it was typed. */
  const undo = () => {
    const before = past.at(-1);
    if (!before || !one) return;
    write({ ...before, fields: { ...before.fields, nom_personnage: one.fields.nom_personnage ?? '' } });
    setPast(past.slice(0, -1));
  };
  /** Only this part of them, in the taste of their trade. */
  const shuffle = (part: Part) => {
    if (!one) return;
    const isOfPart = ([field]: [string, string]) => PART_FIELDS[part].includes(field);
    const other = drawGuest({
      trade: part === 'place' ? null : one.trade, race: one.fields.avatar_race, isFeminine: one.fields.avatar_gender === 'female', language,
    });
    change({ fields: Object.fromEntries([...Object.entries(one.fields).filter((entry) => !isOfPart(entry)), ...Object.entries(other.fields).filter(isOfPart)]) });
  };

  const show = (guests: readonly Somebody[]) => {
    setDraws(hang(draws, guests));
    turn(null);
  };
  const welcome = (guest: Guest) => {
    const newcomer = settle(guest);
    setDraws(hang(draws, [newcomer]));
    turn(newcomer.id);
    open(null);
  };
  const toggleKept = () => {
    if (!one) return;
    if (!isKept(shelf, one.id)) {
      setShelf(keep(shelf, one));
      protectStorage();
      return;
    }
    // Whoever is let go stays on the wall: a second thought finds them there.
    if (!group.some(({ id }) => id === one.id)) setDraws(hang(draws, [one]));
    setShelf(letGo(shelf, one.id));
  };
  const saveBackup = useCallback(() => {
    const now = new Date();
    downloadBlob(new Blob([writeBackup(shelf, now)], { type: 'application/json' }), `chroniques-portraits-${fileDate(now)}.json`);
    setShelf((before) => ({ ...before, savedAt: now.getTime(), isChanged: false }));
  }, [shelf]);
  const bringBack = (text: string) => {
    let people: Somebody[] | null = null;
    try { people = readBackup(JSON.parse(text)); } catch { /* It is not even a file of ours. */ }
    if (!people) return null;
    const { shelf: next, added, known } = restore(shelf, people);
    setShelf(next as Shelf);
    if (added) protectStorage();
    return { added, known };
  };

  const close = () => open(null);
  const drawAgain = () => show(drawGroup({ trade: draws.trade, race: draws.race, language }).map(settle));
  const looking = {
    t, language, draws, ask: (wanted: Partial<Pick<Draws, 'trade' | 'race'>>) => setDraws({ ...draws, ...wanted }),
  };
  const kept = {
    t,
    language,
    shelf,
    saveBackup,
    show: (id: Id) => {
      close();
      turn(id);
    },
    take: (people: readonly Somebody[]) => open({ kind: 'take', people }),
    renameFolder: (from: string, to: string) => setShelf(renameFolder(shelf, from, to)),
  };

  return (
    <main className="workshop" data-alone={one ? true : undefined}>
      <div className="panel" ref={panel}>
        <header className="bar">
          {one ? (
            <>
              <button type="button" className="bar-button" aria-label={t('Revenir au groupe', 'Back to the group')} title={t('Revenir au groupe', 'Back to the group')} onClick={() => turn(null)}><Icon name="back" /></button>
              <h1 className="bar-brand">{one.fields.classe || calledBy(one)}</h1>
              <nav className="bar-actions">
                <button type="button" className="bar-button" aria-label={t('Annuler', 'Undo')} title={t('Annuler', 'Undo')} disabled={!past.length} onClick={undo}><Icon name="undo" /></button>
              </nav>
            </>
          ) : (
            <>
              <h1 className="bar-brand">
                <Logo colors={PORTRAIT_LOGO_COLORS} />
                Chroniques Portraits
              </h1>
              <nav className="bar-actions">
                <button type="button" className="bar-button" aria-haspopup="dialog" aria-label={t('Réglages', 'Settings')} title={t('Réglages', 'Settings')} onClick={() => open({ kind: 'options' })}><Icon name="settings" /></button>
              </nav>
            </>
          )}
        </header>
        {isFull && <p className="hint full" role="alert" data-error>{t('Le navigateur n’a plus de place : sauvegardez dans un fichier.', 'The browser has no room left: save to a file.')}</p>}
        {one ? (
          <PersonPanel
            t={t}
            language={language}
            one={one}
            isKept={isKept(shelf, one.id)}
            folders={[...new Set(shelf.people.map(({ folder }) => folder))].sort((first, other) => first.localeCompare(other, language))}
            nameThem={rename}
            change={change}
            shuffle={shuffle}
            toggleKept={toggleKept}
            take={() => open({ kind: 'take', people: [one] })}
          />
        ) : (
          <Crowd
            {...looking}
            {...kept}
            drawAgain={drawAgain}
            turnTo={(at) => setDraws({ ...draws, at })}
            opened={opened?.kind ?? null}
            openAside={(kind) => open({ kind })}
          />
        )}
      </div>
      <Wall
        key={group.map(({ id }) => id).join()}
        t={t}
        group={onWall}
        chosen={one}
        isKept={(id) => isKept(shelf, id)}
        pick={turn}
        drawAlike={() => { if (one) show([one, ...drawAlike(one, GROUP - 1, language).map(settle)]); }}
        takeGroup={() => open({ kind: 'take', people: onWall })}
      />
      {opened?.kind === 'take' && <Take t={t} language={language} people={opened.people} writePoster={(who, poster) => write({ ...who, poster })} onClose={close} />}
      {opened?.kind === 'bring' && <Bring t={t} language={language} welcome={welcome} onClose={close} />}
      {opened?.kind === 'options' && <Options t={t} settings={settings} shelf={shelf} change={(more) => configure({ ...settings, ...more })} saveBackup={saveBackup} restore={bringBack} onClose={close} />}
      {opened?.kind === 'filters' && (
        <Drawer side="left" title={asideTitles(t).filters} closeLabel={t('Fermer', 'Close')} onClose={close}>
          <Filters {...looking} />
          <button
            type="button"
            className="primary"
            onClick={() => {
              close();
              drawAgain();
            }}
          >
            {t('Tirer huit personnes', 'Draw eight people')}
          </button>
        </Drawer>
      )}
      {opened?.kind === 'kept' && (
        <Drawer side="left" title={asideTitles(t).kept} closeLabel={t('Fermer', 'Close')} onClose={close}>
          {shelf.people.length ? <Kept {...kept} /> : <p className="hint">{t('Personne pour l’instant. « Garder » est à côté du nom de chacun.', 'Nobody yet. “Keep” is beside the name of each of them.')}</p>}
        </Drawer>
      )}
    </main>
  );
}
