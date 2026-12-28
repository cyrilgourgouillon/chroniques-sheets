import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { GraveScene } from '@/features/appearance';
import { characterLevel, isDead, revived } from '@/features/character/model';
import { remember, useCat } from '@/features/collection';
import { useDice, useThrowShown } from '@/features/dice';
import { t, useLanguage } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { NotifyStatus } from '@/shared/types/status';
import Icon from '@/shared/ui/common/Icon';
import { prefersStillness } from '@chroniques/dice-3d/graphics';
import { setMourning, useMagic } from './magic';
import { epitaphOf } from './model';
import './Grave.css';

/** A small hill, and the days that go by. Nothing here is final: the table decides. */
export function Hill({ notify }: { notify: NotifyStatus }) {
  const { data, apply } = useSheet();
  const language = useLanguage();
  const cat = useCat();
  const dialog = useRef<HTMLDialogElement>(null);
  const read = (field: string) => fieldText(data[field]).trim();
  const name = read('nom_personnage') || t('unnamed');
  const level = characterLevel(data);
  const trade = [read('classe') ? t('classAndLevel', { className: read('classe'), level }) : t('levelNumber', { level }), read('sous_classe')].filter(Boolean).join(', ');
  const epitaph = useMemo(() => epitaphOf(fieldText(data.defaut), name)[language], [data.defaut, name, language]);
  const leave = () => setMourning(false);
  const paintSky = ({ day, gold }: { day: number; gold: number }) => {
    dialog.current?.style.setProperty('--day', day.toFixed(3));
    dialog.current?.style.setProperty('--gold', gold.toFixed(3));
  };

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => remember('grave', name), [name]);

  return createPortal(
    <dialog
      ref={dialog}
      className="grave"
      aria-label={t('graveTitle', { name })}
      data-still={prefersStillness() || undefined}
      onCancel={(event) => { event.preventDefault(); leave(); }}
    >
      <div className="grave-stars" aria-hidden="true" />
      <button type="button" className="credits-close" aria-label={t('closeWindow')} onClick={leave}><Icon name="close" /></button>
      <div className="grave-words">
        <p>{t('graveHereLies')}</p>
        <h2>{name}</h2>
        <p className="grave-trade">{trade}</p>
        <p className="grave-epitaph">{epitaph}</p>
      </div>
      <GraveScene data={data} cat={cat} onSky={paintSky} />
      <div className="grave-ways">
        <button
          type="button"
          className="grave-revive"
          onClick={() => {
            leave();
            apply(revived);
            notify(t('graveRevived', { name }), 'success');
          }}
        >
          {t('graveRevive')}
        </button>
        <button type="button" onClick={leave}>{t('graveRest')}</button>
      </div>
    </dialog>,
    document.body,
  );
}

/** Waits for the third failure, and for the dice to leave the table. Once for each death: undoing what followed is not another one. */
export default function Grave({ notify }: { notify: NotifyStatus }) {
  const { data, actionHistory } = useSheet();
  const { rolling } = useDice();
  const isThrowShown = useThrowShown();
  const { isMourning } = useMagic();
  const isGone = isDead(data);
  const [latest] = actionHistory;
  const before = useRef({ isGone, latest: latest?.id });

  useEffect(() => {
    const { current: last } = before;
    const isUndone = last.latest !== undefined && !actionHistory.some(({ id }) => id === last.latest);
    before.current = { isGone, latest: latest?.id };
    // A whole new sheet has lived nothing here.
    if (isGone && !last.isGone && latest && !latest.label && !isUndone) setMourning(true);
    if (!isGone && last.isGone) setMourning(false);
  }, [isGone, latest, actionHistory]);
  useEffect(() => () => setMourning(false), []);

  return isMourning && isGone && !rolling && !isThrowShown ? <Hill notify={notify} /> : null;
}
