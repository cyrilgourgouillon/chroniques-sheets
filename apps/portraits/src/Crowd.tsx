import { useState } from 'react';
import {
  Choice, Icon, Section, type CommonIconName,
} from '@chroniques/ui/controls';
import { nameIn, RACES, type Language } from '@chroniques/portrait';
import { tradeOf, TRADES } from '@chroniques/portrait/crowd';
import { Picture } from '@chroniques/portrait/editor';
import {
  calledBy, describe, foldersOf, LONGEST_FOLDER, type Id, type Somebody,
} from './people';
import type { Shelf } from './shelf';
import type { Draws } from './storage';
import type { Translate } from './words';

const ANY = 'any';

interface FolderProps {
  t: Translate;
  /** Its name, or nothing for those who are in none. */
  folder: string;
  people: readonly Somebody[];
  /** Alone, it needs no title. */
  isOnly: boolean;
  show: (id: Id) => void;
  take: (people: readonly Somebody[]) => void;
  rename: (to: string) => void;
}

function Folder({
  t, folder, people, isOnly, show, take, rename,
}: FolderProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const title = folder || t('Sans dossier', 'No folder');
  const finish = () => {
    const next = draft?.trim();
    if (next && next !== folder) rename(next);
    setDraft(null);
  };
  return (
    <section className="folder" aria-label={title}>
      <header>
        {draft === null ? <h4 data-only={(isOnly && !folder) || undefined}>{title}</h4> : (
          // eslint-disable-next-line jsx-a11y/no-autofocus -- it takes the place of the button that was just pressed
          <input className="typed" autoFocus value={draft} maxLength={LONGEST_FOLDER} aria-label={t('Nom du dossier', 'Name of the folder')} onChange={(event) => setDraft(event.target.value)} onBlur={finish} onKeyDown={(event) => { if (event.key === 'Enter') finish(); }} />
        )}
        {folder && draft === null && <button type="button" className="quiet" onClick={() => setDraft(folder)}>{t('Renommer', 'Rename')}</button>}
        <button type="button" className="quiet" aria-label={`${t('Emporter', 'Take')} : ${title}`} onClick={() => take(people)}>{t('Emporter', 'Take')}</button>
      </header>
      <div className="shelf">
        {people.map((one) => (
          <button key={one.id} type="button" data-person={one.id} title={describe(one)} onClick={() => show(one.id)}>
            <Picture isSmall kind="bust" fields={one.fields} state={one.token.state} />
            <b>{calledBy(one)}</b>
          </button>
        ))}
      </div>
    </section>
  );
}

interface FiltersProps {
  t: Translate;
  language: Language;
  draws: Draws;
  ask: (wanted: Partial<Pick<Draws, 'trade' | 'race'>>) => void;
}

/** Who to look for. */
export function Filters({
  t, language, draws: { trade, race }, ask,
}: FiltersProps) {
  return (
    <>
      <Section title={t('Métier', 'Trade')}>
        <Choice label={t('Métier', 'Trade')} value={trade ?? ANY} options={[{ value: ANY, label: t('Tous', 'All') }, ...TRADES.map(({ value, label }) => ({ value, label: label[language] }))]} onPick={(value) => ask({ trade: value === ANY ? null : value })} />
      </Section>
      <Section title={t('Espèce', 'Species')}>
        <Choice label={t('Espèce', 'Species')} value={race ?? ANY} options={[{ value: ANY, label: t('Toutes', 'All') }, ...RACES.map((one) => ({ value: one.value as string, label: nameIn(language, one) }))]} onPick={(value) => ask({ race: value === ANY ? null : value })} />
      </Section>
    </>
  );
}

interface KeptProps {
  t: Translate;
  language: Language;
  shelf: Shelf;
  show: (id: Id) => void;
  take: (people: readonly Somebody[]) => void;
  renameFolder: (from: string, to: string) => void;
  saveBackup: () => void;
}

/** Who was kept, in their folders. */
export function Kept({
  t, language, shelf, show, take, renameFolder, saveBackup,
}: KeptProps) {
  const folders = foldersOf(shelf.people, language);
  return (
    <>
      {folders.map(({ name, people }) => <Folder key={name} t={t} folder={name} people={people} isOnly={folders.length === 1} show={show} take={take} rename={(to) => renameFolder(name, to)} />)}
      {shelf.isChanged && (
        <div className="unsaved">
          <p className="hint">{shelf.savedAt === null ? t('Ils ne sont que dans ce navigateur.', 'They are only in this browser.') : t('Des changements ne sont que dans ce navigateur.', 'Some changes are only in this browser.')}</p>
          <button type="button" className="framed" onClick={saveBackup}>{t('Sauvegarder', 'Save a copy')}</button>
        </div>
      )}
    </>
  );
}

/** What a phone has no room for beside the wall: it opens from the bar at the bottom. */
export type Aside = 'filters' | 'kept' | 'bring' | 'options';
const TABS: readonly { id: Aside; icon: CommonIconName }[] = [
  { id: 'filters', icon: 'search' }, { id: 'kept', icon: 'star' }, { id: 'bring', icon: 'file' }, { id: 'options', icon: 'settings' },
];

export const asideTitles = (t: Translate): Record<Aside, string> => ({
  filters: t('Chercher', 'Search'), kept: t('Gardés', 'Kept'), bring: t('Importer', 'Import'), options: t('Réglages', 'Settings'),
});

interface CrowdProps extends FiltersProps, KeptProps {
  drawAgain: () => void;
  turnTo: (at: number) => void;
  /** What is already open in a drawer. */
  opened: string | null;
  openAside: (aside: Aside) => void;
}

/** Who to look for, and who was kept. */
export function Crowd({
  drawAgain, turnTo, opened, openAside, ...props
}: CrowdProps) {
  const {
    t, language, draws, shelf, ask,
  } = props;
  const { trade, race, at } = draws;
  const titles = asideTitles(t);
  const kind = RACES.find(({ value }) => value === race);
  const wanted = [tradeOf(trade)?.label[language], kind && nameIn(language, kind)].filter(Boolean).join(', ');
  return (
    <>
      <div className="panel-body">
        {opened !== 'filters' && <Filters t={t} language={language} draws={draws} ask={ask} />}
        {opened !== 'kept' && shelf.people.length > 0 && <Section title={titles.kept}><Kept {...props} /></Section>}
        <button type="button" className="framed" onClick={() => openAside('bring')}>{t('Importer un personnage', 'Import a character')}</button>
      </div>
      <div className="launch">
        <button type="button" className="framed" aria-label={t('Groupe précédent', 'Previous group')} title={t('Groupe précédent', 'Previous group')} disabled={at === 0} onClick={() => turnTo(at - 1)}><Icon name="undo" /></button>
        <button type="button" className="primary" onClick={drawAgain}>
          {t('Tirer huit personnes', 'Draw eight people')}
          {/* A phone does not show the answers beside it. */}
          {wanted && <small aria-hidden="true">{wanted}</small>}
        </button>
        <button type="button" className="framed" aria-label={t('Groupe suivant', 'Next group')} title={t('Groupe suivant', 'Next group')} disabled={at >= draws.groups.length - 1} onClick={() => turnTo(at + 1)}><Icon name="redo" /></button>
      </div>
      <nav className="tabs">
        {TABS.map(({ id, icon }) => (
          <button type="button" key={id} aria-haspopup="dialog" onClick={() => openAside(id)}>
            <Icon name={icon} />
            <span>{titles[id]}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
