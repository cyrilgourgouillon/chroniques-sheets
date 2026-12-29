import {
  useEffect, useMemo, useRef, useState,
} from 'react';
import { MovingPicture, PACE_MS } from '@/features/appearance';
import { remember } from '@/features/collection';
import { t } from '@/shared/i18n';
import { COIN_VALUES } from '@/shared/sheet/currency';
import { drawWhelp } from './pixels/whelp';
import './Secrets.css';

/** What it calls a hoard, in gold. */
export const HOARD_FROM = 1000;
/** How long it keeps an eye open, in pictures. */
const WATCHES_FOR = 46;
/** The time to type another number: a hoard is not there before it is counted. */
const SETTLES_MS = 900;

/** Somebody small has smelt the gold. It lies on it, and it counts. */
export default function Whelp({ coins, who }: { coins: number; who: string }) {
  const isHoard = coins >= HOARD_FROM * COIN_VALUES.po;
  const [isHere, setIsHere] = useState(false);
  const before = useRef(coins);
  const [wakes, setWakes] = useState(0);

  useEffect(() => {
    const isPoorer = coins < before.current;
    before.current = coins;
    if (!isHoard) {
      setIsHere(false);
      return undefined;
    }
    if (isPoorer) setWakes((count) => count + 1);
    const timer = window.setTimeout(() => {
      setIsHere(true);
      remember('whelp', who);
    }, SETTLES_MS);
    return () => window.clearTimeout(timer);
  }, [coins, isHoard, who]);

  useEffect(() => {
    if (!wakes) return undefined;
    const timer = window.setTimeout(() => setWakes(0), WATCHES_FOR * PACE_MS);
    return () => window.clearTimeout(timer);
  }, [wakes]);

  const draw = useMemo(() => {
    let wokeAt: number | null = null;
    return (tick: number) => {
      if (wakes) wokeAt ??= tick;
      return drawWhelp(tick, wokeAt === null ? null : tick - wokeAt);
    };
  }, [wakes]);
  if (!isHere) return null;
  const label = t(wakes ? 'secretWhelpWakes' : 'secretWhelp');
  return <span className="whelp" title={label}><MovingPicture className="whelp-lair" label={label} draw={draw} stillAt={3} /></span>;
}
