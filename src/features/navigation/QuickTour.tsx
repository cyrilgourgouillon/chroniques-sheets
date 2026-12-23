import {
  useEffect, useRef, useState, type CSSProperties,
} from 'react';
import { t, useLanguage, type TranslationKey } from '@/shared/i18n';
import { sectionAnchor, type Chapter } from '@/shared/sheet/sections';
import { scrollBehavior } from '@/shared/utils/scrollTo';
import './QuickTour.css';

type TourStep = {
  target: string;
  title: TranslationKey;
  description: TranslationKey;
  /** Where a phone has to be for the target to show. */
  chapter?: Chapter;
};

const STEPS: readonly TourStep[] = [
  {
    target: '#sheet-band', title: 'quickTourBandTitle', description: 'quickTourBandDescription', chapter: 'combat',
  },
  {
    target: '.hp', title: 'quickTourHitPointsTitle', description: 'quickTourHitPointsDescription', chapter: 'combat',
  },
  {
    target: `#${sectionAnchor('caracteristiques')}`, title: 'quickTourAbilitiesTitle', description: 'quickTourAbilitiesDescription', chapter: 'tests',
  },
  {
    target: `#${sectionAnchor('armes')}`, title: 'quickTourWeaponsTitle', description: 'quickTourWeaponsDescription', chapter: 'combat',
  },
  { target: `#${sectionAnchor('sorts')} .level, #${sectionAnchor('capacites')}`, title: 'quickTourSuppliesTitle', description: 'quickTourSuppliesDescription' },
  { target: '.dock-in, .chapters-die', title: 'quickTourDiceTitle', description: 'quickTourDiceDescription' },
  { target: '.search', title: 'quickTourSearchTitle', description: 'quickTourSearchDescription' },
  { target: '#toolbar-actions, #toolbar-menu-toggle', title: 'quickTourMenuTitle', description: 'quickTourMenuDescription' },
];

type SpotlightRect = {
  spotlightTop: number;
  left: number;
  width: number;
  height: number;
  cardTop: number;
  cardLeft: number;
};

type BackdropStyles = {
  above: CSSProperties;
  left: CSSProperties;
  right: CSSProperties;
  bottom: CSSProperties;
};

interface QuickTourProps {
  isOpen: boolean;
  onClose: () => void;
  onShowChapter: (chapter: Chapter) => void;
}

function getSpotlightRect(target: Element): SpotlightRect {
  const rect = target.getBoundingClientRect();
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = window.innerHeight;
  const cardWidth = Math.min(360, viewportWidth - 24);
  const cardHeight = Math.min(220, viewportHeight - 24);
  const left = Math.max(4, Math.min(rect.left - 7, viewportWidth - 4));
  const cardLeft = Math.min(Math.max(12, rect.left), viewportWidth - cardWidth - 12);
  const fitsBelow = rect.bottom + cardHeight + 12 <= viewportHeight;

  return {
    spotlightTop: Math.max(4, rect.top - 7),
    left,
    width: Math.min(viewportWidth - left - 4, rect.width + 14),
    height: rect.height + 14,
    cardTop: fitsBelow
      ? rect.bottom + 12
      : Math.max(12, rect.top - cardHeight - 12),
    cardLeft,
  };
}

function getBackdropStyles(rect: SpotlightRect): BackdropStyles {
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = window.innerHeight;
  const topEdge = Math.max(0, Math.min(rect.spotlightTop, viewportHeight));
  const left = Math.max(0, Math.min(rect.left, viewportWidth));
  const right = Math.max(left, Math.min(rect.left + rect.width, viewportWidth));
  const bottom = Math.max(topEdge, Math.min(rect.spotlightTop + rect.height, viewportHeight));
  const sideHeight = bottom - topEdge;

  return {
    above: {
      top: 0,
      left: 0,
      width: viewportWidth,
      height: topEdge,
    },
    left: {
      top: topEdge,
      left: 0,
      width: left,
      height: sideHeight,
    },
    right: {
      top: topEdge,
      left: right,
      width: viewportWidth - right,
      height: sideHeight,
    },
    bottom: {
      top: bottom,
      left: 0,
      width: viewportWidth,
      height: viewportHeight - bottom,
    },
  };
}

export default function QuickTour({
  isOpen, onClose, onShowChapter,
}: QuickTourProps) {
  useLanguage();
  const dialogRef = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);
  const [steps, setSteps] = useState<readonly TourStep[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(null);
  const currentStep = steps[stepIndex];

  useEffect(() => {
    if (!isOpen) return;
    setSteps(STEPS.filter(({ target }) => document.querySelector(target)));
    setStepIndex(0);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !currentStep) {
      setSpotlightRect(null);
      return undefined;
    }
    const targets = () => Array.from(document.querySelectorAll<HTMLElement>(currentStep.target));
    const chapter = currentStep.chapter ?? targets()[0]?.closest<HTMLElement>('[data-chapter]')?.dataset.chapter;
    if (chapter) onShowChapter(chapter as Chapter);

    const measure = () => {
      const target = targets().find((element) => element.getClientRects().length > 0);
      if (target) setSpotlightRect(getSpotlightRect(target));
      return target;
    };
    // Once the page has turned to the right chapter.
    let frame = window.requestAnimationFrame(() => {
      const target = measure();
      if (!target) return;
      // Taller than the screen, a part is read from its top.
      const tall = target.getBoundingClientRect().height > window.innerHeight * 0.6;
      target.scrollIntoView({ behavior: scrollBehavior(), block: tall ? 'start' : 'center', inline: 'nearest' });
    });
    const handleViewportChange = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(measure);
    };
    window.addEventListener('scroll', handleViewportChange, { passive: true });
    window.addEventListener('resize', handleViewportChange);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', handleViewportChange);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, [currentStep, isOpen, onShowChapter]);

  useEffect(() => {
    if (isOpen && currentStep && spotlightRect && !wasOpen.current) {
      wasOpen.current = true;
      window.requestAnimationFrame(() => dialogRef.current?.querySelector('button')?.focus());
    } else if (!isOpen && wasOpen.current) {
      wasOpen.current = false;
      const returnFocusTarget = ['btn-help', 'toolbar-menu-toggle'].map((id) => document.getElementById(id)).find((element) => element?.getClientRects().length);
      returnFocusTarget?.focus({ preventScroll: true });
    }
  }, [currentStep, isOpen, spotlightRect]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeydown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      const buttons = Array.from(dialog?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
      const first = buttons[0];
      const last = buttons.at(-1);
      if (!dialog || !first || !last) return;
      const focusIsOutside = !dialog.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || focusIsOutside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || focusIsOutside)) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [isOpen, onClose]);

  if (!isOpen || !currentStep || !spotlightRect) return null;

  const isLastStep = stepIndex === steps.length - 1;
  const spotlightStyle = {
    top: spotlightRect.spotlightTop,
    left: spotlightRect.left,
    width: spotlightRect.width,
    height: spotlightRect.height,
  } satisfies CSSProperties;
  const cardStyle = {
    top: spotlightRect.cardTop,
    left: spotlightRect.cardLeft,
  } satisfies CSSProperties;
  const backdropStyles = getBackdropStyles(spotlightRect);

  return (
    <>
      <div className="quick-tour-blocker" aria-hidden="true">
        <div className="quick-tour-backdrop-shade" style={backdropStyles.above} />
        <div className="quick-tour-backdrop-shade" style={backdropStyles.left} />
        <div className="quick-tour-backdrop-shade" style={backdropStyles.right} />
        <div className="quick-tour-backdrop-shade" style={backdropStyles.bottom} />
      </div>
      <div className="quick-tour-spotlight" style={spotlightStyle} aria-hidden="true" />
      <section
        ref={dialogRef}
        className="quick-tour-card"
        style={cardStyle}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-tour-title"
        aria-describedby="quick-tour-description"
      >
        <div className="quick-tour-progress" aria-live="polite">
          {t('quickTourProgress', { current: stepIndex + 1, total: steps.length })}
        </div>
        <h2 id="quick-tour-title">{t(currentStep.title)}</h2>
        <p id="quick-tour-description">{t(currentStep.description)}</p>
        <div className="quick-tour-actions">
          <button type="button" className="quick-tour-close" onClick={onClose}>{t('quickTourClose')}</button>
          <div className="quick-tour-step-actions">
            <button
              type="button"
              className="quick-tour-previous"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((current) => current - 1)}
            >
              {t('quickTourPrevious')}
            </button>
            <button
              type="button"
              className="quick-tour-next"
              onClick={() => (isLastStep ? onClose() : setStepIndex((current) => current + 1))}
            >
              {t(isLastStep ? 'quickTourFinish' : 'quickTourNext')}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
