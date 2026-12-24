import {
  useEffect, useMemo, useRef, useState, type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Campfire, MovingPicture, PACE_MS, readLook,
} from '@/features/appearance';
import { PixelGrid } from '@/features/appearance/pixels/PixelGrid';
import { characterLevel } from '@/features/character/model';
import {
  hasFoundAll, RAREST_SET, remember, usedCode, useCat, useCollection,
} from '@/features/collection';
import { diceSetNamed, diceSetOf, hasRandomDice } from '@/features/dice/model';
import { t } from '@/shared/i18n';
import { COIN_TYPES, readPurse } from '@/shared/sheet/currency';
import { fieldText } from '@/shared/sheet/fieldText';
import { readHitPoints } from '@/shared/sheet/model';
import { filledRows, type RowListKey } from '@/shared/sheet/rowLists';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { SheetData } from '@/shared/sheet/types';
import Icon from '@/shared/ui/common/Icon';
import Logo from '@/shared/ui/common/Logo';
import { prefersStillness } from '@/shared/utils/stillness';
import { everyoneBy, setUpFamily } from './pixels/family';
import { drawTheft, THEFT, THEFT_ENDS } from './pixels/wall';
import './Secrets.css';

/** How long a line takes to go by. */
const LINE_MS = 1150;
const NAMES_SHOWN = 3;

type Line = readonly [role: string, names: readonly string[]];

const named = (data: SheetData, list: RowListKey) => filledRows(data, list).map(({ title }) => title).filter(Boolean);

/** Who played, with what, and what happened to them. Only what the sheet and the games can tell. */
function useLines(): Line[] {
  const { data } = useSheet();
  const cat = useCat();
  const { deeds } = useCollection();
  const read = (field: string) => fieldText(data[field]).trim();
  const list = (names: string[]) => (names.length > NAMES_SHOWN ? [...names.slice(0, NAMES_SHOWN), t('creditsAndMore', { count: names.length - NAMES_SHOWN })] : names);
  const times = (count: number | undefined, key: 'creditsFumbles' | 'creditsTriumphs' | 'creditsNights' | 'creditsReturns') => (count ? [t(key, { count })] : []);
  const level = characterLevel(data);
  const trade = [read('espece'), read('classe') ? t('classAndLevel', { className: read('classe'), level }) : t('levelNumber', { level })].filter(Boolean).join(', ');
  const { maximum } = readHitPoints(data);
  const purse = readPurse(data);
  const coins = COIN_TYPES.filter((coin) => purse[coin]).reverse().map((coin) => `${purse[coin]} ${t(coin).toLowerCase()}`).join(', ');
  const quests = filledRows(data, 'quetes').filter(({ row }) => data[`quete${row}_statut`] === 'terminee').map(({ title }) => title);
  const lines: Line[] = [
    [t('creditsStarring'), [read('nom_personnage') || t('unnamed'), trade]],
    [t('creditsFrom'), [read('historique')].filter(Boolean)],
    [t('creditsStunts'), [...(maximum ? [t('creditsHitPoints', { count: maximum })] : []), ...(read('classe_armure') ? [t('creditsArmor', { value: read('classe_armure') })] : [])]],
    [t('creditsWeapons'), list(named(data, 'armes'))],
    [t('creditsEffects'), list(named(data, 'sorts'))],
    [t('creditsStory'), list(quests)],
    [t('creditsBudget'), [coins || t('creditsNoBudget')]],
    [t('creditsDice'), [t(hasRandomDice(data) ? 'randomDice' : diceSetNamed(diceSetOf(data)).nameKey), ...times(deeds.naturalTwenties, 'creditsTriumphs'), ...times(deeds.naturalOnes, 'creditsFumbles')]],
    [t('creditsLodging'), times(deeds.nights, 'creditsNights')],
    [t('creditsBackFromDead'), times(deeds.returns, 'creditsReturns')],
    [t('creditsCat'), cat ? [cat.name || t('creditsCatNameless')] : []],
  ];
  return lines.filter(([, names]) => names.length > 0);
}

/** The die was left on the table. It should not have been. */
function Theft() {
  const cat = useCat();
  const draw = useMemo(() => (tick: number) => drawTheft(new PixelGrid(THEFT.width, THEFT.height), cat, tick), [cat]);
  return <MovingPicture className="credits-theft" label={t(cat ? 'creditsTheft' : 'creditsDieLeaves')} draw={draw} stillAt={34} endsAt={THEFT_ENDS} />;
}

/** Whoever has found everything has met everybody. They come and sit by the fire, one by one, for as long as the names go by. */
function Family({ isOver, rollMs }: { isOver: boolean; rollMs: number }) {
  const { data } = useSheet();
  const cat = useCat();
  const look = useMemo(() => readLook(data), [data]);
  const [first, pace] = [24, Math.max(12, Math.floor((rollMs / PACE_MS - 60) / 8))];
  const family = useMemo(() => setUpFamily(look, cat, { first, pace }), [look, cat, first, pace]);
  const draw = useMemo(() => (tick: number) => family(tick, isOver), [family, isOver]);
  return (
    <div className="credits-family" data-over={isOver || undefined}>
      <MovingPicture className="credits-photo" label={t('creditsFamily')} draw={draw} stillAt={everyoneBy(first, pace)} />
    </div>
  );
}

/** The end of the story, by the fire. */
export default function Credits({ onClose }: { onClose: () => void }) {
  const { data } = useSheet();
  const cat = useCat();
  const lines = useLines();
  const collection = useCollection();
  // Seeing the credits is itself one of the finds: it is written down as they open.
  const [isComplete] = useState(() => hasFoundAll({ ...collection, memories: { credits: { on: '', who: '' }, ...collection.memories } }));
  const dialog = useRef<HTMLDialogElement>(null);
  const [isOver, setIsOver] = useState(prefersStillness);
  const who = fieldText(data.nom_personnage);
  const count = lines.reduce((sum, [, names]) => sum + names.length + 1.4, isComplete ? 11 : 7);
  const rollMs = Math.round(count * LINE_MS);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => remember('credits', who), [who]);

  return createPortal(
    <dialog
      ref={dialog}
      className="credits"
      aria-label={t('creditsTitle')}
      data-still={prefersStillness() || undefined}
      data-complete={isComplete || undefined}
      style={{ '--roll': `${rollMs}ms` } as CSSProperties}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      <button type="button" className="credits-close" aria-label={t('closeWindow')} onClick={onClose}><Icon name="close" /></button>
      <div className="credits-sky">
        <div className="credits-roll" onAnimationEnd={({ target, currentTarget }) => { if (target === currentTarget) setIsOver(true); }}>
          <Logo className="credits-logo" />
          <h2>{t('chronicles')}</h2>
          <dl>
            {lines.map(([role, names]) => (
              <div key={role}>
                <dt>{role}</dt>
                {names.map((name) => <dd key={name}>{name}</dd>)}
              </div>
            ))}
          </dl>
          <p>{t('creditsKobold')}</p>
          {isComplete && (
            <p className="credits-thanks">
              {t(usedCode(collection) ? 'creditsThanksCode' : 'creditsThanks')}
              {collection.found.includes(RAREST_SET) && <span>{t('creditsThanksEclipse')}</span>}
            </p>
          )}
          <p className="credits-author">{t('creditsMadeBy')}</p>
        </div>
      </div>
      <div className="credits-ground">
        {isComplete ? <Family isOver={isOver} rollMs={rollMs} /> : (
          <>
            {/* The same cat cannot be in two places. */}
            <Campfire data={data} cat={isOver ? null : cat} />
            {isOver && <Theft />}
          </>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
