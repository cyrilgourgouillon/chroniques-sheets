import { useEffect, useRef, useState } from 'react';
import {
  AT_REST, BLINKING, MOODS, STILL_MOODS, type Beat, type Mood, type Pose,
} from '@/features/appearance';
import { isDying, momentOf } from '@/features/character/model';
import { useDice } from '@/features/dice';
import { useSheet } from '@/shared/sheet/SheetContext';
import { prefersStillness } from '@chroniques/dice-3d/graphics';

const BLINK_MS = 130;
/** Uneven, so that it does not tick like a clock. The dice alone draw random numbers. */
const BETWEEN_BLINKS_MS = [4100, 2700, 5900, 3400, 6300];
const CANDLE_MS = 190;

/** What the last throw and the last change of the sheet are to the character, and the ones already lived. */
function useNews() {
  const { lastRoll, rolling } = useDice();
  const { data, actionHistory } = useSheet();
  const [latest] = actionHistory;
  const critical = rolling ? undefined : lastRoll?.critical;
  const moment = latest ? momentOf(latest, data) : null;
  return {
    actionHistory,
    isDown: isDying(data),
    roll: critical ? `${critical} ${lastRoll?.id}` : null,
    change: moment && `${moment} ${latest.id}`,
  };
}

function moodOf({ roll, change, isDown }: { roll: string | null; change: string | null; isDown: boolean }): Mood | null {
  const isTriumph = roll?.startsWith('reussite');
  if (change?.startsWith('night')) return 'night';
  if (change?.startsWith('fall')) return 'fall';
  if (change?.startsWith('waking')) return isTriumph ? 'revived' : 'waking';
  // Nothing else reaches a character at 0 hit points.
  if (isDown) return null;
  if (roll) return isTriumph ? 'joy' : 'shame';
  if (change?.startsWith('blow')) return 'blow';
  return change ? 'healing' : null;
}

/** The character blinks from time to time, and lives through what the dice and the sheet put them through. */
export function useLiveliness(): Pose {
  const {
    actionHistory, isDown, roll, change,
  } = useNews();
  const lived = useRef({
    roll, change, changes: new Set(actionHistory.map(({ id }) => id)), latest: actionHistory[0]?.id,
  });
  const [pose, setPose] = useState(AT_REST);

  useEffect(() => {
    let timer = 0;
    let count = 0;
    const wait = (duration: number, next: () => void) => { timer = window.setTimeout(next, duration); };
    const rest = () => {
      if (isDown) {
        // The flames alone still move.
        setPose({ ...AT_REST, candles: { tick: count } });
        count += 1;
        if (!prefersStillness()) wait(CANDLE_MS, rest);
        return;
      }
      setPose(AT_REST);
      wait(BETWEEN_BLINKS_MS[count % BETWEEN_BLINKS_MS.length], () => {
        count += 1;
        if (!prefersStillness()) setPose(BLINKING);
        wait(BLINK_MS, rest);
      });
    };
    const play = ([[beat, duration], ...beats]: readonly Beat[]) => {
      setPose(beat);
      wait(duration, beats.length ? () => play(beats) : rest);
    };

    const { current: before } = lived;
    const latest = change?.split(' ')[1];
    // A change that comes back to the top once the next one is undone was lived already.
    const isChangeNew = change !== null && change !== before.change && (latest === before.latest || !before.changes.has(String(latest)));
    const mood = moodOf({ roll: roll === before.roll ? null : roll, change: isChangeNew ? change : null, isDown });
    if (latest) before.changes.add(latest);
    Object.assign(before, { roll, change, latest });
    const scene = mood && (prefersStillness() ? STILL_MOODS : MOODS)[mood];
    wait(0, scene ? () => play(scene) : rest);
    return () => window.clearTimeout(timer);
  }, [roll, change, isDown]);

  return pose;
}
