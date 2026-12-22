import { useEffect, useRef, useState } from 'react';
import { AT_REST, PixelAvatar, type Pose } from '@/features/appearance';
import { useDice } from '@/features/dice';
import { t } from '@/shared/i18n';
import { useEditing } from '@/shared/sheet/editing';
import { useSheet } from '@/shared/sheet/SheetContext';
import { prefersStillness } from '@/shared/utils/stillness';

const BLINK_MS = 130;
/** Uneven, so that it does not tick like a clock. The dice alone draw random numbers. */
const BETWEEN_BLINKS_MS = [4100, 2700, 5900, 3400, 6300];
const BLINKING: Pose = { eyes: 'shut', lift: 0 };

type Beat = readonly [lift: number, duration: number];
const HOP = [3, 5, 5, 3, 0, 2, 0].map((lift): Beat => [lift, 70]);
/** Once when the die lands, and once more when its scene has cleared. */
const JOY: readonly Beat[] = [...HOP, [0, 3900], ...HOP, [0, 1600]];
const QUIET_JOY: readonly Beat[] = [[0, 6000]];

/** The character blinks from time to time, and jumps for joy on a natural 20. */
function useLiveliness(): Pose {
  const { lastRoll, rolling } = useDice();
  const triumph = !rolling && lastRoll?.critical === 'reussite' ? lastRoll.id : null;
  const oldTriumph = useRef(triumph);
  const [pose, setPose] = useState(AT_REST);

  useEffect(() => {
    let timer = 0;
    let blinks = 0;
    const wait = (duration: number, next: () => void) => { timer = window.setTimeout(next, duration); };
    const rest = () => {
      setPose(AT_REST);
      wait(BETWEEN_BLINKS_MS[blinks % BETWEEN_BLINKS_MS.length], () => {
        blinks += 1;
        if (!prefersStillness()) setPose(BLINKING);
        wait(BLINK_MS, rest);
      });
    };
    const rejoice = ([[lift, duration], ...beats]: readonly Beat[]) => {
      setPose({ eyes: 'happy', lift });
      wait(duration, beats.length ? () => rejoice(beats) : rest);
    };
    const isNew = triumph !== null && triumph !== oldTriumph.current;
    wait(0, isNew ? () => rejoice(prefersStillness() ? QUIET_JOY : JOY) : rest);
    return () => window.clearTimeout(timer);
  }, [triumph]);

  return pose;
}

export default function Portrait() {
  const { data } = useSheet();
  const { edit } = useEditing();
  const pose = useLiveliness();
  return (
    <button type="button" className="who-portrait" aria-label={t('editAppearance')} title={t('editAppearance')} onClick={() => edit({ kind: 'portrait' })}>
      <PixelAvatar data={data} pose={pose} />
    </button>
  );
}
