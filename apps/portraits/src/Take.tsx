import { useEffect, useMemo, useState } from 'react';
import {
  Choice, Drawer, Section, Switch,
} from '@chroniques/ui/controls';
import { downloadBlob } from '@chroniques/common';
import { PNG_SCALE } from '@chroniques/common/pixels';
import {
  portraitFile, SPRITE, styleFile, TOKEN_SIZE, type Language,
} from '@chroniques/portrait';
import { Picture } from '@chroniques/portrait/editor';
import {
  imageOf, namesFor, zipOf, type ImageKind,
} from './images';
import {
  calledBy, describe, hasNamesakes, numbered, type PosterChoice, type Somebody,
} from './people';
import { PosterForm } from './PosterForm';
import type { Translate } from './words';

type Kinds = ImageKind | 'both';
const KINDS: Record<Kinds, readonly ImageKind[]> = { token: ['token'], portrait: ['portrait'], both: ['token', 'portrait'] };

interface TakeProps {
  t: Translate;
  language: Language;
  people: readonly Somebody[];
  /** What was written on the poster of somebody. */
  writePoster: (one: Somebody, poster: PosterChoice) => void;
  onClose: () => void;
}

interface TakeOneProps extends Pick<TakeProps, 't' | 'language' | 'writePoster'> {
  one: Somebody;
  say: (words: string) => void;
}

function TakeOne({
  t, language, one, writePoster, say,
}: TakeOneProps) {
  const [images, setImages] = useState<Record<ImageKind, { url: string; blob: Blob }> | null>(null);
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    let urls: string[] = [];
    let isGone = false;
    Promise.all([imageOf(one, 'portrait'), imageOf(one, 'token')]).then((blobs) => {
      if (isGone) return;
      urls = blobs.map((blob) => URL.createObjectURL(blob));
      setImages({ portrait: { url: urls[0], blob: blobs[0] }, token: { url: urls[1], blob: blobs[1] } });
    }).catch(() => say(t('Les images n’ont pas pu être préparées.', 'The images could not be prepared.')));
    return () => {
      isGone = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [one, say, t]);
  const name = one.fields.nom_personnage?.trim();
  const copy = async (file: object, done: string) => {
    const text = JSON.stringify(file);
    try {
      await navigator.clipboard.writeText(text);
      setCode(null);
      say(done);
    } catch {
      setCode(text);
      say(t('Le navigateur refuse la copie : sélectionnez le texte.', 'The browser refuses to copy: select the text.'));
    }
  };
  const sizes: Record<ImageKind, string> = {
    portrait: `${SPRITE.width * PNG_SCALE} × ${SPRITE.height * PNG_SCALE} px`, token: `${TOKEN_SIZE * PNG_SCALE} × ${TOKEN_SIZE * PNG_SCALE} px, ${t('fond transparent', 'transparent background')}`,
  };
  const copyStyle = () => copy(styleFile(one.fields), t('Style copié. Dans Sheets, ouvrez le portrait de votre personnage, puis « Coller un style ».', 'Style copied. In Sheets, open the portrait of your character, then “Paste a style”.'));
  const copyCompanion = () => copy(portraitFile(one.fields), t('Copié. Dans Sheets, collez-le dans « Inviter un compagnon ».', 'Copied. In Sheets, paste it into “Invite a companion”.'));
  const titles: Record<ImageKind, string> = { portrait: t('Portrait', 'Portrait'), token: t('Jeton', 'Token') };
  return (
    <>
      <div className="files">
        {(['portrait', 'token'] as const).map((kind) => (
          <figure key={kind}>
            <span>{images && <img src={images[kind].url} alt={`${titles[kind]} : ${describe(one)}`} />}</span>
            <figcaption>
              <b>{titles[kind]}</b>
              <small>{sizes[kind]}</small>
            </figcaption>
            <button type="button" className="framed" disabled={!images} aria-label={`${t('Enregistrer', 'Save')} : ${titles[kind]}`} onClick={() => images && downloadBlob(images[kind].blob, namesFor([one], kind, t('jeton', 'token'))[0])}>{t('Enregistrer', 'Save')}</button>
          </figure>
        ))}
      </div>
      <Section title={t('Pour Chroniques Sheets', 'For Chroniques Sheets')}>
        <p className="aside">{t('Votre personnage peut prendre ce visage et cette tenue. Son nom et sa fiche ne changent pas.', 'Your character can take this face and these clothes. Their name and their sheet do not change.')}</p>
        <button type="button" className="primary" onClick={copyStyle}>{t('Copier le style', 'Copy the style')}</button>
        <p className="aside">
          {name ? t(`${name} peut aussi s’asseoir à la table d’un personnage, comme n’importe quel compagnon.`, `${name} can also sit at the table of a character, like any companion.`)
            : t('Avec un nom, cette personne peut aussi s’asseoir à la table d’un personnage.', 'With a name, this person can also sit at the table of a character.')}
        </p>
        <button type="button" className="framed" disabled={!name} onClick={copyCompanion}>{t('Copier le compagnon', 'Copy the companion')}</button>
        {code && <textarea className="typed" readOnly rows={3} value={code} aria-label={t('Texte à copier', 'Text to copy')} onFocus={(event) => event.currentTarget.select()} />}
      </Section>
      <PosterForm t={t} language={language} one={one} write={(poster) => writePoster(one, poster)} say={say} />
    </>
  );
}

function TakeMany({ t, people, say }: { t: Translate; people: readonly Somebody[]; say: (words: string) => void }) {
  const [kinds, setKinds] = useState<Kinds>('token');
  const [isNumbered, setNumbered] = useState(true);
  const [isBusy, setBusy] = useState(false);
  const ready = useMemo(() => (isNumbered ? numbered(people) : people), [people, isNumbered]);
  const count = people.length * KINDS[kinds].length;
  const saveAll = async () => {
    setBusy(true);
    try {
      downloadBlob(await zipOf(ready, KINDS[kinds], t('jeton', 'token')), `${t('portraits', 'portraits')}-${people.length}.zip`);
      say(t('Le fichier est prêt.', 'The file is ready.'));
    } catch {
      say(t('Le fichier n’a pas pu être préparé.', 'The file could not be prepared.'));
    }
    setBusy(false);
  };
  return (
    <>
      <div className="many">
        {ready.map((one) => (
          <span key={one.id}>
            <Picture isSmall kind={kinds === 'portrait' ? 'portrait' : 'token'} fields={one.fields} state={one.token.state} token={one.token} />
            <small>{calledBy(one)}</small>
          </span>
        ))}
      </div>
      <Section title={t('Images', 'Images')}>
        <Choice label={t('Images', 'Images')} value={kinds} options={[{ value: 'token', label: t('Jetons', 'Tokens') }, { value: 'portrait', label: t('Portraits', 'Portraits') }, { value: 'both', label: t('Les deux', 'Both') }]} onPick={(value) => setKinds(value as Kinds)} />
        {hasNamesakes(people) && kinds !== 'portrait' && <Switch label={t('Numéroter les homonymes', 'Number the namesakes')} hint={t('Garde 1, Garde 2…', 'Guard 1, Guard 2…')} checked={isNumbered} onChange={setNumbered} />}
        <button type="button" className="primary" disabled={isBusy} onClick={saveAll}>{t(`Enregistrer ${count} images`, `Save ${count} images`)}</button>
        <p className="aside">{t('Elles arrivent dans un seul fichier zip.', 'They come in a single zip file.')}</p>
      </Section>
    </>
  );
}

/** Out of the application: images for a map or for notes, and a portrait for a sheet. */
export function Take({
  t, language, people, writePoster, onClose,
}: TakeProps) {
  const [said, say] = useState('');
  return (
    <Drawer side="left" title={t('Emporter', 'Take')} closeLabel={t('Fermer', 'Close')} onClose={onClose}>
      {people.length === 1 ? <TakeOne t={t} language={language} one={people[0]} writePoster={writePoster} say={say} /> : <TakeMany t={t} people={people} say={say} />}
      <p className="hint" role="status">{said}</p>
    </Drawer>
  );
}
