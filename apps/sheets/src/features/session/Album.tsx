import { useEffect, useRef, useState } from 'react';
import { describeParty, PixelAvatar } from '@/features/appearance';
import { useCat } from '@/features/collection';
import { drawPhoto } from '@/features/companions';
import { useArmedAction } from '@/shared/hooks/useArmedAction';
import { t, useLanguage } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { NotifyStatus } from '@/shared/types/status';
import ImageActions from '@/shared/ui/common/ImageActions';
import { Segments } from '@chroniques/ui/controls';
import { fileDate } from '@chroniques/common';
import {
  countedLines, headlines, sessionDay, sessionHonor, sessionLength, type AlbumPage,
} from './model';
import { drawSessionCard } from './sessionCard';
import './Album.css';

const nameOf = ({ who }: AlbumPage) => fieldText(who.nom_personnage).trim() || t('unnamed');
const PLACE = 'inn';

/** The sessions that are over, the latest first. */
export function AlbumList({ pages, onLook }: { pages: readonly AlbumPage[]; onLook: (page: AlbumPage) => void }) {
  useLanguage();
  return (
    <ol className="album">
      {pages.map((page) => {
        const { stats, who, party } = page;
        const [twenties, ones] = headlines(stats);
        return (
          <li key={stats.startedAt}>
            <button type="button" onClick={() => onLook(page)}>
              <span aria-hidden="true"><PixelAvatar data={who} bust /></span>
              <span className="album-day">
                <strong>{sessionDay(stats)}</strong>
                <small>{[sessionHonor(stats, who).title, sessionLength(stats), party.length > 0 && t('albumParty', { count: party.length + 1 })].filter(Boolean).join(' · ')}</small>
              </span>
              <span className="album-dice" title={[twenties, ones].map(({ value, label }) => `${value} ${label}`).join(', ')}>
                <b data-kind="triumph">{`${twenties.value} × 20`}</b>
                <b data-kind="failure">{`${ones.value} × 1`}</b>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

type View = 'card' | 'photo';

interface AlbumCardProps {
  page: AlbumPage;
  notify: NotifyStatus;
  onBack: () => void;
  onRemove: () => void;
}

/** One session, on the same card as the evening it was played. Whoever was there poses beside it. */
export function AlbumCard({
  page, notify, onBack, onRemove,
}: AlbumCardProps) {
  const { data } = useSheet();
  const language = useLanguage();
  const cat = useCat();
  const canvas = useRef<HTMLCanvasElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState<View>('card');
  const [isReady, setIsReady] = useState(false);
  const { armed, trigger, disarm } = useArmedAction(onRemove);
  const { stats, who, party } = page;
  const { theme } = data;

  useEffect(() => {
    if (!canvas.current) return;
    // The page wears the theme of today: the album is all of a piece.
    const somebody = { ...who, theme };
    const drawn = view === 'photo'
      ? drawPhoto(canvas.current, {
        people: [somebody, ...party], place: PLACE, cat, date: new Date(stats.startedAt),
      })
      : drawSessionCard(canvas.current, stats, somebody);
    drawn.then(() => setIsReady(true), () => setIsReady(false));
  }, [view, stats, who, party, theme, cat, language]);
  // What was pressed in the list is gone.
  useEffect(() => back.current?.focus({ preventScroll: true }), []);

  const name = nameOf(page);
  const label = view === 'photo'
    ? t('partyPhotoOf', { scene: describeParty([who, ...party], PLACE) })
    : t('sessionImage', { name, ...sessionHonor(stats, who), lines: [...headlines(stats), ...countedLines(stats)].map((line) => `${line.value} ${line.label}`).join(', ') });
  return (
    <div className="session-view">
      <span className="session-card" data-view={view} role="img" aria-label={label}><canvas ref={canvas} /></span>
      <div className="session-acts">
        {party.length > 0 && <Segments label={t('albumView')} value={view} options={[{ value: 'card', label: t('albumCard') }, { value: 'photo', label: t('partyPhoto') }]} onPick={setView} />}
        <ImageActions canvas={canvas} isReady={isReady} fileName={`${view === 'photo' ? t('partyPhotoFile') : 'bilan'}-${name}-${fileDate(new Date(stats.startedAt))}`} notify={notify} />
        <div className="session-more">
          <button ref={back} type="button" className="session-everything" onClick={onBack}>{t('backToAlbum')}</button>
        </div>
        <button type="button" className="secondary session-restart" data-armed={armed || undefined} onClick={trigger} onBlur={disarm}>{t(armed ? 'confirmRemoveFromAlbum' : 'removeFromAlbum')}</button>
      </div>
    </div>
  );
}
