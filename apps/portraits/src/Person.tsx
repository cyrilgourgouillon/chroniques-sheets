import { useState } from 'react';
import {
  Choice, Icon, Section,
} from '@chroniques/ui/controls';
import {
  HIGHEST_NUMBER, nameIn, RINGS, STATES, type Language, type Ring,
} from '@chroniques/portrait';
import { Picture, PortraitEditor, type Part } from '@chroniques/portrait/editor';
import { LONGEST_FOLDER, type Somebody, type TokenChoice } from './people';
import type { Translate } from './words';

const ringNames = (t: Translate): Record<Ring, string> => ({
  metal: t('Du cadre', 'Of the frame'), ally: t('Allié', 'Ally'), neutral: t('Neutre', 'Neutral'), foe: t('Ennemi', 'Foe'), none: t('Sans anneau', 'No ring'),
});

function TokenPart({
  t, language, one, change,
}: { t: Translate; language: Language; one: Somebody; change: (more: Partial<TokenChoice>) => void }) {
  const { token, fields } = one;
  const names = ringNames(t);
  const isFeminine = fields.avatar_gender === 'female';
  const faces = <Value extends string>(label: string, value: Value, answers: readonly { value: Value; label: string }[], tokenWith: (value: Value) => TokenChoice, pick: (value: Value) => void) => (
    <div className="answer-faces" role="radiogroup" aria-label={label}>
      {answers.map((answer) => (
        <label key={answer.value}>
          <input type="radio" name={label} checked={value === answer.value} onChange={() => pick(answer.value)} />
          <Picture isSmall kind="token" fields={fields} state={tokenWith(answer.value).state} token={tokenWith(answer.value)} />
          <b>{answer.label}</b>
        </label>
      ))}
    </div>
  );
  const count = (number: number) => change({ number: Math.min(HIGHEST_NUMBER, Math.max(0, number)) });
  return (
    <>
      <Section title={t('Anneau', 'Ring')}>
        {faces(t('Anneau', 'Ring'), token.ring, RINGS.map((value) => ({ value, label: names[value] })), (ring) => ({ ...token, ring }), (ring) => change({ ring }))}
      </Section>
      <Section title={t('Numéro', 'Number')}>
        <div className="stepper">
          <button type="button" aria-label={t('Un de moins', 'One less')} disabled={token.number === 0} onClick={() => count(token.number - 1)}>−</button>
          <strong aria-live="polite">{token.number || t('Aucun', 'None')}</strong>
          <button type="button" aria-label={t('Un de plus', 'One more')} disabled={token.number === HIGHEST_NUMBER} onClick={() => count(token.number + 1)}>+</button>
        </div>
      </Section>
      <Section title={t('État', 'State')}>
        {faces(t('État', 'State'), token.state, STATES.map((state) => ({ value: state.value, label: nameIn(language, state, isFeminine) })), (state) => ({ ...token, state }), (state) => change({ state }))}
        <p className="aside">{t('L’état reste ici : dans Sheets, il vient de la fiche.', 'The state stays here: in Sheets, it comes from the sheet.')}</p>
      </Section>
    </>
  );
}

const NONE = '';

function FolderChoice({
  t, value, folders, move,
}: { t: Translate; value: string; folders: readonly string[]; move: (folder: string) => void }) {
  const [isOpen, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const go = (folder: string) => {
    move(folder);
    setDraft('');
    setOpen(false);
  };
  return (
    <div className="folder-choice">
      <button type="button" className="quiet" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>{`${t('Dossier', 'Folder')} : ${value || t('aucun', 'none')}`}</button>
      {isOpen && (
        <>
          <Choice label={t('Dossier', 'Folder')} value={value} options={[{ value: NONE, label: t('Aucun', 'None') }, ...folders.filter(Boolean).map((name) => ({ value: name, label: name }))]} onPick={go} />
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (draft.trim()) go(draft.trim());
            }}
          >
            <input className="typed" value={draft} maxLength={LONGEST_FOLDER} placeholder={t('Nouveau dossier', 'New folder')} aria-label={t('Nouveau dossier', 'New folder')} onChange={(event) => setDraft(event.target.value)} />
            <button type="submit" className="framed" disabled={!draft.trim()}>{t('Créer', 'Create')}</button>
          </form>
        </>
      )}
    </div>
  );
}

interface PersonProps {
  t: Translate;
  language: Language;
  one: Somebody;
  isKept: boolean;
  folders: readonly string[];
  /** A name is typed letter by letter: only the field undoes it. */
  nameThem: (words: string) => void;
  change: (more: Partial<Somebody>) => void;
  shuffle: (part: Part) => void;
  toggleKept: () => void;
  take: () => void;
}

/** Everything that can be changed of somebody, beside their portrait. */
export function PersonPanel({
  t, language, one, isKept, folders, nameThem, change, shuffle, toggleKept, take,
}: PersonProps) {
  return (
    <>
      <div className="identity">
        <input className="typed" value={one.fields.nom_personnage ?? ''} maxLength={60} placeholder={t('Son nom', 'Their name')} aria-label={t('Son nom', 'Their name')} onChange={(event) => nameThem(event.target.value)} />
        <button type="button" className="framed keep" aria-pressed={isKept} onClick={toggleKept}>
          <Icon name="star" />
          {isKept ? t('Gardé', 'Kept') : t('Garder', 'Keep')}
        </button>
        <button type="button" className="primary" onClick={take}>{t('Emporter', 'Take')}</button>
        {isKept && <FolderChoice t={t} value={one.folder} folders={folders} move={(folder) => change({ folder })} />}
      </div>
      <div className="panel-body">
        <PortraitEditor
          key={one.id}
          fields={one.fields}
          language={language}
          onChange={(more) => change({ fields: { ...one.fields, ...more } })}
          onShuffle={shuffle}
          more={{ label: t('Jeton', 'Token'), content: <TokenPart t={t} language={language} one={one} change={(more) => change({ token: { ...one.token, ...more } })} /> }}
        />
      </div>
    </>
  );
}
