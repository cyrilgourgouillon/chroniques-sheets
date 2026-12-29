import { useMemo, useRef } from 'react';
import { t } from '@/shared/i18n';
import type { SheetData } from '@/shared/sheet/types';
import { readLook } from './avatarLook';
import MovingPicture from './MovingPicture';
import type { CatLook } from './pixels/cat';
import { AT_PEACE, setUpGrave, skyAt } from './pixels/grave';

interface GraveSceneProps {
  data: SheetData;
  cat: CatLook | null;
  /** What the sky has become, for the page behind: the drawing has none of its own. */
  onSky: (sky: ReturnType<typeof skyAt>) => void;
}

/** Where the character rests, for now: a small hill, on which the nights and the days go by. */
export default function GraveScene({ data, cat, onSky }: GraveSceneProps) {
  const latest = useRef(onSky);
  latest.current = onSky;
  const draw = useMemo(() => {
    const grave = setUpGrave(readLook(data));
    return (tick: number) => {
      latest.current(skyAt(tick));
      return grave({ tick, cat });
    };
  }, [data, cat]);
  return <MovingPicture className="grave-scene" label={t(cat ? 'graveSceneWithCat' : 'graveScene')} draw={draw} stillAt={AT_PEACE} />;
}
