import {
  lazy, Suspense, useEffect, useRef,
} from 'react';
import { fameOf } from '@/features/appearance';
import { remember, useCollection } from '@/features/collection';
import { isJailed, useDice } from '@/features/dice';
import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { NotifyStatus } from '@/shared/types/status';
import Fireworks from './Fireworks';
import Grave from './Grave';
import { setRacing, useMagic } from './magic';
import Night from './Night';
import { useLogoTaps } from './useLogoTaps';
import './Secrets.css';

/** Only fetched by who has to run. */
const Race = lazy(() => import('./race/Race'));

const TOLD_AFTER_MS = 4200;
const NOTEBOOK_NOTICE_MS = 6000;
/** Nobody speaks over them. */
const QUIET: readonly string[] = ['box', 'credits', 'grave', 'race'];

/** Watches for what nobody was told about, and writes it in the notebook. */
export default function Surprises({ notify }: { notify: NotifyStatus }) {
  const { data } = useSheet();
  const { log, rolling } = useDice();
  const { memories, hasCat } = useCollection();
  const { isRacing } = useMagic();
  const who = fieldText(data.nom_personnage);
  const isDieJailed = !rolling && isJailed(log);
  const fame = fameOf(who);
  const hadCat = useRef(hasCat);
  const pages = Object.keys(memories).filter((keepsake) => !QUIET.includes(keepsake)).length;
  const announcedPages = useRef(pages);

  useLogoTaps(() => setRacing(true));
  useEffect(() => { if (isDieJailed) remember('jail', who); }, [isDieJailed, who]);
  useEffect(() => { if (fame) remember(fame, who); }, [fame, who]);
  useEffect(() => {
    if (hasCat && !hadCat.current) remember('cat', who);
    hadCat.current = hasCat;
  }, [hasCat, who]);
  useEffect(() => {
    if (pages <= announcedPages.current) {
      announcedPages.current = pages;
      return undefined;
    }
    // What was just found speaks first.
    const timer = window.setTimeout(() => {
      const isFirst = !announcedPages.current;
      announcedPages.current = pages;
      if (isFirst) notify(t('notebookFound'), 'info', { icon: 'notebook', durationMs: NOTEBOOK_NOTICE_MS });
      else notify(t('notebookPage'), 'info');
    }, TOLD_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [pages, notify]);

  return (
    <>
      <Night />
      <Fireworks />
      <Grave notify={notify} />
      {isRacing && <Suspense><Race onClose={() => setRacing(false)} /></Suspense>}
    </>
  );
}
