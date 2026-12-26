import {
  lazy, Suspense, useEffect, useRef, useState,
} from 'react';
import { fameOf } from '@/features/appearance';
import { hasInspiration } from '@/features/character/model';
import {
  callEclipse, findEverything, hasNews, leftToFind, RAREST_SET, remember, useCollection, useOldCode,
} from '@/features/collection';
import {
  isJailed, onNoDie, setOmens, useDice,
} from '@/features/dice';
import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { NotifyStatus } from '@/shared/types/status';
import EveryDie from './EveryDie';
import Fireworks from './Fireworks';
import Grave from './Grave';
import {
  launchFireworks, setNight, setRacing, setStacking, setThrowingAll, useMagic,
} from './magic';
import Night from './Night';
import NoDie from './NoDie';
import Seal from './Seal';
import { useLogoTaps } from './useLogoTaps';
import './Secrets.css';

/** Only fetched by who has to run. */
const Race = lazy(() => import('./race/Race'));
/** And this one by who has some patience. */
const Tower = lazy(() => import('./tower/Tower'));

const TOLD_AFTER_MS = 4200;
const NOTEBOOK_NOTICE_MS = 10_000;
/** Nobody speaks over them. */
const QUIET: readonly string[] = ['box', 'credits', 'everyDie', 'grave', 'nothing', 'race', 'ritual', 'tower'];

/** Watches for what nobody was told about, and writes it in the notebook. */
export default function Surprises({ notify }: { notify: NotifyStatus }) {
  const { data } = useSheet();
  const { log, rolling } = useDice();
  const collection = useCollection();
  const {
    memories, hasCat, found,
  } = collection;
  const {
    isRacing, isStacking, isThrowingAll, isDark,
  } = useMagic();
  /** Both of what no code gives. */
  const hasLast = found.includes(RAREST_SET) && memories.ritual !== undefined;
  const isInspired = hasInspiration(data);
  const who = fieldText(data.nom_personnage);
  const isDieJailed = !rolling && isJailed(log);
  const fame = fameOf(who);
  const hadCat = useRef(hasCat);
  // The first set also opens the notebook, even when no secret has been found.
  // Subsequent sets already have their own gift card.
  const pages = Object.keys(memories).filter((keepsake) => !QUIET.includes(keepsake)).length + Number(found.length > 0);
  const announcedPages = useRef(pages);
  /** Nothing to announce to who has just been there. */
  const isUnread = hasNews(collection);
  const firstNoticeUntil = useRef(0);
  const [isSealShown, setIsSealShown] = useState(false);
  /** The formula of a die that nobody has ever seen. */
  const [noDie, setNoDie] = useState<string | null>(null);
  useEffect(() => onNoDie(setNoDie), []);
  /** Apart from the code itself, which has just been found. */
  const left = leftToFind(collection) - Number(!memories.code);

  useOldCode(() => {
    if (left > 0) {
      setIsSealShown(true);
      return;
    }
    remember('code', who);
    notify(t('sealNothingLeft'), 'info', { icon: 'star' });
  });
  const breakSeal = () => {
    setIsSealShown(false);
    // All the pages come at once: one message for all of them, and not the one that tells of a single page.
    announcedPages.current = Infinity;
    findEverything(who);
    launchFireworks();
    notify(t(hasLast ? 'sealBroken' : 'sealBrokenButOne'), 'info', { icon: 'star' });
  };

  // By night, two dice may be held for long enough to bring the sun and the moon together. The dice are told, and nobody else.
  useEffect(() => {
    if (!isDark) return undefined;
    setOmens({
      ritual: {
        isInspired,
        onAligned: () => callEclipse(who),
        onRefused: () => notify(t('ritualRefused'), 'info', { icon: 'star' }),
        onOver: () => setNight(false),
      },
    });
    return () => setOmens({ ritual: null });
  }, [isDark, isInspired, who, notify]);
  useLogoTaps(() => setRacing(true));
  useEffect(() => { if (isDieJailed) remember('jail', who); }, [isDieJailed, who]);
  useEffect(() => { if (fame) remember(fame, who); }, [fame, who]);
  useEffect(() => {
    if (hasCat && !hadCat.current) remember('cat', who);
    hadCat.current = hasCat;
  }, [hasCat, who]);
  useEffect(() => {
    if (pages <= announcedPages.current || !isUnread) {
      if (pages < announcedPages.current) firstNoticeUntil.current = 0;
      announcedPages.current = pages;
      return undefined;
    }
    // What was just found speaks first.
    // Let the initial explanation remain visible for its entire lifetime, even if
    // several more secrets are discovered while it is being read.
    const delay = Math.max(TOLD_AFTER_MS, firstNoticeUntil.current - Date.now());
    const timer = window.setTimeout(() => {
      const isFirst = !announcedPages.current;
      announcedPages.current = pages;
      if (isFirst) firstNoticeUntil.current = Date.now() + NOTEBOOK_NOTICE_MS;
      notify(t(isFirst ? 'notebookFound' : 'notebookPage'), 'info', { icon: 'notebook', durationMs: NOTEBOOK_NOTICE_MS });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [pages, isUnread, notify]);

  return (
    <>
      <Night />
      <Fireworks />
      <Grave notify={notify} />
      {isThrowingAll && <EveryDie who={who} onEnd={() => setThrowingAll(false)} />}
      {noDie !== null && <NoDie formula={noDie} who={who} onEnd={() => setNoDie(null)} />}
      <Seal isOpen={isSealShown} left={left} isOneKept={!hasLast} onBreak={breakSeal} onClose={() => setIsSealShown(false)} />
      {isStacking && <Suspense><Tower onClose={() => setStacking(false)} /></Suspense>}
      {isRacing && <Suspense><Race onClose={() => setRacing(false)} /></Suspense>}
    </>
  );
}
