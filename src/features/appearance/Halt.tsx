import {
  useEffect, useMemo, useRef,
} from 'react';
import { t } from '@/shared/i18n';
import type { SheetData } from '@/shared/sheet/types';
import { prefersStillness } from '@/shared/utils/stillness';
import { readLook } from './avatarLook';
import MovingPicture from './MovingPicture';
import { setUpHalt } from './pixels/halt';
import type { CatLook } from './pixels/cat';
import type { DaySight } from './pixels/sights';

const SIGHT_KEYS = {
  dragon: 'sightDragon', crow: 'sightCrow', butterfly: 'sightButterfly', cube: 'sightCube',
} as const;
/** By then the crow is on its branch, the dragon over the glade and the butterfly at rest. */
const STILL_AT = 52;

interface HaltProps {
  data: SheetData;
  cat?: CatLook | null;
  /** The cat was touched. */
  onCat?: () => void;
  /** Hit dice spent since the panel opened. */
  bites: number;
  sight?: DaySight | null;
}

/** The character sits down for a meal while the player spends hit dice: each of them is a bite. */
export default function Halt({
  data, cat = null, onCat, bites, sight = null,
}: HaltProps) {
  const latest = useRef({ bites, bittenAt: -Infinity });
  const clock = useRef(0);
  useEffect(() => {
    if (bites !== latest.current.bites) latest.current = { bites, bittenAt: prefersStillness() ? -Infinity : clock.current };
  }, [bites]);
  // Healing changes the sheet at each bite: the scene goes on.
  const look = useMemo(() => readLook(data), [data]);
  const halt = useMemo(() => setUpHalt(look), [look]);
  const draw = useMemo(() => (tick: number) => {
    clock.current = tick;
    return halt({
      tick, bites: latest.current.bites, since: tick - latest.current.bittenAt, cat, sight,
    });
  }, [halt, cat, sight]);
  const label = [t(cat ? 'haltWithCat' : 'haltDescription'), ...(sight ? [t(SIGHT_KEYS[sight])] : [])].join('. ');
  return (
    <div className="rest-stage">
      <MovingPicture className="rest-scene" label={label} draw={draw} stillAt={STILL_AT} />
      {cat && onCat && <button type="button" className="spot-cat" data-day aria-label={t('meetCat')} title={t('meetCat')} onClick={onCat} />}
    </div>
  );
}
