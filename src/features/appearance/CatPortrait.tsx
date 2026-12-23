import { useMemo, useRef } from 'react';
import { t } from '@/shared/i18n';
import MovingPicture from './MovingPicture';
import type { CatLook } from './pixels/cat';
import { drawAtHome } from './pixels/visit';

/** The cat on its cushion. It purrs when it is stroked, and forgets nobody. */
export default function CatPortrait({ cat, label }: { cat: CatLook; label: string }) {
  const clock = useRef(0);
  const strokedAt = useRef(-Infinity);
  const { coat, collar } = cat;
  const draw = useMemo(() => (tick: number) => {
    clock.current = tick;
    return drawAtHome({ coat, collar }, tick, tick - strokedAt.current);
  }, [coat, collar]);
  return (
    <div className="rest-stage">
      <MovingPicture className="rest-scene cat-home" label={label} draw={draw} stillAt={0} />
      <button type="button" className="spot-home" aria-label={t('strokeCat')} onClick={() => { strokedAt.current = clock.current; navigator.vibrate?.([40, 50, 40, 50, 40]); }} />
    </div>
  );
}
