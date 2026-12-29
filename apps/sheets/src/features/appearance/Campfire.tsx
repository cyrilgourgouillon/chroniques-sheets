import { useMemo, useRef } from 'react';
import { t } from '@/shared/i18n';
import { nameOf } from '@/shared/sheet/companions';
import { fieldText } from '@/shared/sheet/fieldText';
import type { SheetData } from '@/shared/sheet/types';
import { readLook } from './avatarLook';
import MovingPicture from './MovingPicture';
import { POKES, setUpCamp, type Bed } from './pixels/camp';
import { CURLS_UP, STRAY, type CatLook } from './pixels/cat';
import type { NightSight } from './pixels/sights';

/** The eyelids drop twice before they stay shut. */
const DROWSY: readonly (readonly [from: number, to: number])[] = [[10, 12], [18, 22]];
const ASLEEP = 27;

const SIGHT_KEYS = {
  shootingStars: 'sightShootingStars', fullMoon: 'sightFullMoon', northernLights: 'sightNorthernLights', bloodMoon: 'sightBloodMoon',
} as const;
const CAT_KEYS = { fire: 'campfireWithCat', blanket: 'campfireWithCatOnBlanket', head: 'campfireWithCatOnHead' } as const;

interface CampfireProps {
  data: SheetData;
  cat?: CatLook | null;
  /** Where it feels like sleeping. Nobody sleeps on a hat. */
  bed?: Bed;
  /** The cat was touched. */
  onCat?: () => void;
  /** The fire was poked often enough for a marshmallow. */
  onTreat?: () => void;
  /** How close the cat has come, from 0 to 1, as long as it only watches. */
  watcher?: number;
  sight?: NightSight | null;
  /** Who sleeps on the other side of the fire. */
  friend?: SheetData | null;
}

/** The character settles by the fire while the player reads what the night gives back. A cat may come too. */
export default function Campfire({
  data, cat = null, bed: wanted = 'fire', onCat, onTreat, watcher, sight = null, friend = null,
}: CampfireProps) {
  const fire = useRef({ pokes: 0, pokedAt: -Infinity });
  const clock = useRef(0);
  const bed = wanted === 'head' && !['', 'none'].includes(fieldText(data.avatar_hat_style)) ? 'blanket' : wanted;
  const draw = useMemo(() => {
    const camp = setUpCamp(readLook(data), friend && readLook(friend));
    return (tick: number) => {
      clock.current = tick;
      const { pokes, pokedAt } = fire.current;
      return camp({
        tick,
        asleep: tick >= ASLEEP,
        drowsy: DROWSY.some(([from, to]) => tick >= from && tick < to),
        cat: cat ? bed : undefined,
        catLook: cat ?? STRAY,
        watcher,
        sight,
        pokes,
        sincePoke: tick - pokedAt,
      });
    };
  }, [data, cat, bed, watcher, sight, friend]);
  const label = [
    t(cat ? CAT_KEYS[bed] : 'campfireDescription'),
    ...(!cat && watcher !== undefined ? [t('campfireWatched')] : []),
    ...(sight ? [t(SIGHT_KEYS[sight])] : []),
    ...(friend ? [t('restCompanion', { name: nameOf(friend) })] : []),
  ].join('. ');
  const poke = () => {
    fire.current = { pokes: fire.current.pokes + 1, pokedAt: clock.current };
    if (fire.current.pokes === POKES.offered) onTreat?.();
  };
  return (
    <div className="rest-stage" data-shared={friend ? 'night' : undefined}>
      {/* Shown still, everybody is asleep already. */}
      <MovingPicture className="rest-scene" label={label} draw={draw} stillAt={CURLS_UP} />
      <div className="rest-spots">
        {onTreat && <button type="button" className="spot-fire" tabIndex={-1} aria-label={t('pokeFire')} onClick={poke} />}
        {cat && onCat && <button type="button" className="spot-cat" data-bed={bed} aria-label={t('meetCat')} title={t('meetCat')} onClick={onCat} />}
      </div>
    </div>
  );
}
