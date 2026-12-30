import { useEffect, useRef, useState } from 'react';
import { downloadBlob, fileNameOf } from '@chroniques/common';
import { Choice, Section } from '@chroniques/ui/controls';
import type { Language } from '@chroniques/portrait';
import {
  BLANK_POSTER, calledBy, LONGEST_REASON, LONGEST_REWARD, type PosterChoice, type Somebody,
} from './people';
import { drawPoster, posterWords } from './poster';
import type { Translate } from './words';

const imageOf = (canvas: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) => { canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no image'))), 'image/png'); });
const canCopy = () => typeof ClipboardItem === 'function' && Boolean(navigator.clipboard?.write);

interface PosterFormProps {
  t: Translate;
  language: Language;
  one: Somebody;
  write: (poster: PosterChoice) => void;
  say: (words: string) => void;
}

/** Their face on every door of the town: a picture to show around the table. */
export function PosterForm({
  t, language, one, write, say,
}: PosterFormProps) {
  const [choice, setChoice] = useState(one.poster ?? BLANK_POSTER);
  const [isOpen, setOpen] = useState(Boolean(one.poster));
  const canvas = useRef<HTMLCanvasElement>(null);
  const change = (more: Partial<PosterChoice>) => {
    const next = { ...choice, ...more };
    setChoice(next);
    write(next);
  };
  useEffect(() => {
    if (isOpen && canvas.current) drawPoster(canvas.current, one, choice, language).catch(() => say(t('L’avis n’a pas pu être dessiné.', 'The poster could not be drawn.')));
  }, [isOpen, one, choice, language, say, t]);

  const hand = async (use: (image: Promise<Blob>) => Promise<unknown>, done: string) => {
    if (!canvas.current) return;
    try {
      await use(imageOf(canvas.current));
      say(done);
    } catch {
      say(t('Le navigateur refuse : enregistrez l’image.', 'The browser refuses: save the image instead.'));
    }
  };
  // The browser is given the promise: it would refuse an image that comes after the click.
  const copy = () => hand((image) => navigator.clipboard.write([new ClipboardItem({ 'image/png': image })]), t('L’avis est copié.', 'The poster is copied.'));
  const keep = () => hand(async (image) => downloadBlob(await image, `${[t('avis', 'poster'), fileNameOf(calledBy(one), 'portrait')].join('-')}.png`), t('L’avis est enregistré.', 'The poster is saved.'));
  const words = posterWords(one, choice, language);
  return (
    <Section title={t('Avis de recherche', 'Wanted poster')}>
      {isOpen ? (
        <>
          <span className="poster" role="img" aria-label={[words.title, words.note, words.name, words.reason, words.reward && `${words.rewardLabel} : ${words.reward}`].filter(Boolean).join('. ')}><canvas ref={canvas} /></span>
          <Choice label={t('Avis', 'Poster')} value={choice.cause} options={[{ value: 'any', label: t('Mort ou vif', 'Dead or alive') }, { value: 'alive', label: t('Vivant', 'Alive') }, { value: 'missing', label: t('Disparu', 'Missing') }]} onPick={(cause) => change({ cause: cause as PosterChoice['cause'] })} />
          <label className="written">
            {t('Pourquoi', 'Why')}
            <input className="typed" value={choice.reason} maxLength={LONGEST_REASON} placeholder={t('Vol de chevaux, injure au bourgmestre', 'Horse theft, insulting the mayor')} onChange={(event) => change({ reason: event.target.value })} />
          </label>
          <label className="written">
            {t('Récompense', 'Reward')}
            <input className="typed" value={choice.reward} maxLength={LONGEST_REWARD} placeholder={t('150 pièces d’or', '150 gold pieces')} onChange={(event) => change({ reward: event.target.value })} />
          </label>
          <div className="pair">
            {canCopy() && <button type="button" className="framed" onClick={copy}>{t('Copier l’image', 'Copy the image')}</button>}
            <button type="button" className="framed" onClick={keep}>{t('Enregistrer l’avis', 'Save the poster')}</button>
          </div>
        </>
      ) : (
        <>
          <p className="aside">{t('Son visage sur toutes les portes de la ville : une image à montrer à la table.', 'Their face on every door of the town: a picture to show around the table.')}</p>
          <button type="button" className="framed" onClick={() => setOpen(true)}>{t('Préparer l’avis', 'Make the poster')}</button>
        </>
      )}
    </Section>
  );
}
