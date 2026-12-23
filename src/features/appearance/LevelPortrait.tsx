import { useMemo } from 'react';
import { t } from '@/shared/i18n';
import type { SheetData } from '@/shared/sheet/types';
import { readLook } from './avatarLook';
import MovingPicture from './MovingPicture';
import { metalOf, type Metal } from './pixels/frame';
import { AT_REST, drawPortrait, type Pose } from './pixels/portrait';

const NEW_METAL_KEYS = { silver: 'frameInSilver', gold: 'frameInGold', legend: 'frameInViolet' } as const;

const POURED_FROM = 5;
const POURED_FOR = 20;
const HOP = [3, 5, 5, 3, 0, 2];
const ENDS = POURED_FROM + POURED_FOR + HOP.length + 9;

/** The metal runs around the frame, then the character jumps for joy. */
function poseAt(tick: number, from: Metal): Pose {
  const poured = (tick - POURED_FROM) / POURED_FOR;
  if (poured < 1) return { ...AT_REST, happening: { kind: 'rising', casting: { from, at: Math.max(0, poured) } } };
  const hop = tick - POURED_FROM - POURED_FOR;
  return hop < HOP.length + 8 ? { eyes: 'happy', lift: HOP[hop] ?? 0 } : AT_REST;
}

/** The character at a level just gained. The frame of the portrait follows the level: a new metal is told. */
export default function LevelPortrait({ data, level, isNew }: { data: SheetData; level: number; isNew: boolean }) {
  const [from, to] = [metalOf(level - 1), metalOf(level)];
  const draw = useMemo(() => {
    const look = readLook(data);
    return (tick: number) => drawPortrait(look, { pose: isNew ? poseAt(tick, from) : AT_REST });
  }, [data, from, isNew]);
  return (
    <div className="level-portrait">
      <MovingPicture className="pixel-avatar" label={t('avatarPortrait')} draw={draw} stillAt={ENDS} endsAt={isNew ? ENDS : 0} />
      {from !== to && to !== 'bronze' && <p>{t(NEW_METAL_KEYS[to])}</p>}
    </div>
  );
}
