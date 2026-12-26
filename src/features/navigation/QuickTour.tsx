import {
  useEffect, useLayoutEffect, useRef, useState, type CSSProperties,
} from 'react';
import { TurnTracker } from '@/features/combat';
import { t, useLanguage } from '@/shared/i18n';
import { getPreferences } from '@/shared/preferences';
import type { EditTarget } from '@/shared/sheet/editing';
import type { Chapter } from '@/shared/sheet/sections';
import SheetProvider from '@/shared/sheet/SheetProvider';
import { scrollBehavior } from '@/shared/utils/scrollTo';
import {
  placeCard, scrollPlace, shadesAround, spotlightOn, type Box,
} from './placement';
import {
  stepsFor, TOURS, type TourId, type TourStep,
} from './tours';
import './QuickTour.css';

interface QuickTourProps {
  /** Null while nobody asks for a guide. */
  tour: TourId | null;
  onClose: () => void;
  onShowChapter: (chapter: Chapter) => void;
  /** Opens the panel that a step tells about, or closes it. */
  onShowPanel: (panel: EditTarget | null) => void;
}

const nothing = () => {};
/** A fight that nobody fights: the second round, its bonus action already spent. */
function TurnSample() {
  return (
    <figure className="quick-tour-sample" inert>
      <SheetProvider data={{ tour: '2', tour_bonus: 'true' }} update={nothing} apply={nothing} actionHistory={[]} undoneActions={[]} rollback={nothing} redo={nothing}>
        <TurnTracker notify={nothing} />
      </SheetProvider>
      <figcaption className="visually-hidden">{t('tourSample')}</figcaption>
    </figure>
  );
}

/** What the card draws is not on the page. */
const targetsOf = ({ target }: TourStep) => target.split(', ').flatMap((selector) => [...document.querySelectorAll<HTMLElement>(selector)]).filter((element) => !element.closest('.quick-tour-card'));
const isShown = (element: Element) => element.getClientRects().length > 0;
/** The first that shows, in the order of the step. */
const targetOf = (step: TourStep) => targetsOf(step).find(isShown);
/** What is lit up, unless the card has to draw it. */
const needsSample = (step: TourStep) => step.sample === 'turn' && !targetsOf(step).some((element) => element.matches('.turn'));
/** These stay where they are while the page scrolls. */
const STILL = '#toolbar, .dock, .chapters, .turn, .drawer';

/** Lights up a part of the page at a time, and tells what it is for. Nothing can be changed meanwhile. */
export default function QuickTour({
  tour, onClose, onShowChapter, onShowPanel,
}: QuickTourProps) {
  const language = useLanguage();
  const card = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);
  const [steps, setSteps] = useState<readonly TourStep[]>([]);
  const [index, setIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<Box | null>(null);
  const [place, setPlace] = useState<Pick<Box, 'top' | 'left'> | null>(null);
  const step = tour ? steps[index] : undefined;

  useEffect(() => {
    if (!tour) return;
    const hand = window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
    // What a panel holds is only there once it is open.
    setSteps(stepsFor(tour, hand, getPreferences()).filter((one) => one.panel || targetsOf(one).length > 0));
    setIndex(0);
  }, [tour]);

  useEffect(() => {
    if (!step) {
      setSpotlight(null);
      return undefined;
    }
    onShowPanel(step.panel ?? null);
    const chapter = step.chapter ?? targetsOf(step)[0]?.closest<HTMLElement>('[data-chapter]')?.dataset.chapter;
    if (chapter) onShowChapter(chapter as Chapter);

    const measure = () => {
      const target = targetOf(step);
      if (target) setSpotlight(spotlightOn(target.getBoundingClientRect(), window));
      return target;
    };
    const bring = () => {
      const target = measure();
      if (!target || target.closest(STILL)) return;
      const head = document.getElementById('toolbar')?.offsetHeight ?? 0;
      const { top: from, height } = target.getBoundingClientRect();
      window.scrollBy({ top: from - scrollPlace(height, card.current?.offsetHeight ?? 280, { head, innerHeight: window.innerHeight }), behavior: scrollBehavior() });
    };
    // Once the page has turned to the right chapter, and the panel is there.
    let frame = window.requestAnimationFrame(bring);
    const follow = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(measure);
    };
    // A panel slides in, and the page moves under it.
    const settled = window.setTimeout(() => {
      const box = targetOf(step)?.getBoundingClientRect();
      // Nothing to show here: the guide goes on without it.
      if (!box) setIndex((current) => (current < steps.length - 1 ? current + 1 : current));
      // The chapter was still turning: the page has moved since.
      else if (box.bottom < 0 || box.top > window.innerHeight) bring();
      else follow();
    }, 260);
    window.addEventListener('scroll', follow, { passive: true });
    window.addEventListener('resize', follow);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(settled);
      window.removeEventListener('scroll', follow);
      window.removeEventListener('resize', follow);
    };
  }, [step, steps.length, onShowChapter, onShowPanel]);

  // The card is as tall as what it tells: it is only placed once it is there.
  useLayoutEffect(() => {
    if (spotlight && card.current) setPlace(placeCard(spotlight, { width: card.current.offsetWidth, height: card.current.offsetHeight }, window));
  }, [spotlight, step, language]);

  const isReady = step !== undefined && spotlight !== null;
  useEffect(() => {
    if (isReady) {
      wasOpen.current = true;
      // A panel that opens takes the focus for itself.
      const frame = window.requestAnimationFrame(() => {
        if (!card.current?.contains(document.activeElement)) card.current?.querySelector<HTMLButtonElement>('.quick-tour-next')?.focus({ preventScroll: true });
      });
      return () => window.cancelAnimationFrame(frame);
    }
    if (!tour && wasOpen.current) {
      wasOpen.current = false;
      ['btn-help', 'toolbar-menu-toggle'].map((id) => document.getElementById(id)).find((element) => element && isShown(element))?.focus({ preventScroll: true });
    }
    return undefined;
  }, [isReady, index, tour]);

  useEffect(() => {
    if (!tour) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const buttons = [...card.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []];
      const [first, last] = [buttons[0], buttons.at(-1)];
      if (!first || !last) return;
      const isOutside = !card.current?.contains(document.activeElement);
      if (event.shiftKey ? document.activeElement === first || isOutside : document.activeElement === last || isOutside) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    // Before the panel, which also answers to these keys.
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [tour, onClose]);

  if (!tour || !step || !spotlight) return null;

  const isLast = index === steps.length - 1;
  return (
    <>
      <div className="quick-tour-blocker" aria-hidden="true">
        {shadesAround(spotlight, window).map((style, side) => (
          // eslint-disable-next-line react/no-array-index-key -- the four sides of the light
          <div key={side} className="quick-tour-backdrop-shade" style={style} />
        ))}
      </div>
      <div className="quick-tour-spotlight" style={spotlight satisfies CSSProperties} aria-hidden="true" />
      <section
        ref={card}
        className="quick-tour-card"
        style={place ?? undefined}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-tour-title"
        aria-describedby="quick-tour-description"
      >
        <header>
          <p className="quick-tour-progress" aria-live="polite">
            <b>{t(TOURS[tour].titleKey)}</b>
            {` ${t('quickTourProgress', { current: index + 1, total: steps.length })}`}
          </p>
          <div className="quick-tour-steps" aria-hidden="true">
            {steps.map(({ title }, one) => <i key={title.en} data-done={one <= index || undefined} />)}
          </div>
        </header>
        <h2 id="quick-tour-title">{step.title[language]}</h2>
        <div id="quick-tour-description">
          <p>{step.text[language]}</p>
          {needsSample(step) && <TurnSample />}
          {step.points && step.points.length > 0 && <ul>{step.points.map((point) => <li key={point.en}>{point[language]}</li>)}</ul>}
        </div>
        <div className="quick-tour-actions">
          <button type="button" className="quick-tour-close" onClick={onClose}>{t('quickTourClose')}</button>
          <div className="quick-tour-step-actions">
            <button type="button" className="quick-tour-previous" disabled={index === 0} onClick={() => setIndex(index - 1)}>{t('quickTourPrevious')}</button>
            <button type="button" className="quick-tour-next" onClick={() => (isLast ? onClose() : setIndex(index + 1))}>{t(isLast ? 'quickTourFinish' : 'quickTourNext')}</button>
          </div>
        </div>
      </section>
    </>
  );
}
