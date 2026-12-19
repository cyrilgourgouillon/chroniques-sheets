import { t } from '@/shared/i18n';
import { formatModifier } from '@/shared/utils/formatModifier';
import { useEffect, useRef, useState } from 'react';
import { criticalOf, isDieDropped, parseDiceExpression } from '../model/dice';
import { useDice } from '../context/DiceContext';
import { CRITICAL_LABELS } from '../model/diceTypes';

const RESULT_HOLD_MS = 3200;

function flightLabel(label: string) {
  const separator = ' · ';
  const lastSeparator = label.lastIndexOf(separator);
  const formulaStart = lastSeparator < 0 ? 0 : lastSeparator + separator.length;
  const expression = parseDiceExpression(label.slice(formulaStart));
  if (!expression) return label;
  const diceTerms = expression.groups
    .map(({ count, sides }) => `${count === 1 ? '' : count}d${sides}`)
    .join(' + ');
  return label.slice(0, formulaStart) + diceTerms;
}

/** Read by screen readers, invisible on screen. */
const VISUALLY_HIDDEN = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
} as const;

export default function DiceFlash({ reduceMotion = false, dismissOnClick = true }) {
  const { lastRoll, reveal } = useDice();
  const still = reduceMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!lastRoll) return null;

  return (
    <DieThrow
      key={lastRoll.id}
      roll={lastRoll}
      reduceMotion={still}
      dismissOnClick={dismissOnClick}
      reveal={reveal}
    />
  );
}

function DieThrow({
  roll, reduceMotion, dismissOnClick, reveal,
}) {
  const [landed, setLanded] = useState(false);
  const [visible, setVisible] = useState(true);
  const resultOnly = roll.inTray && reduceMotion;
  const settled = resultOnly || landed;
  const scene = useRef<HTMLDivElement>(null);
  const modifierText = useRef<HTMLSpanElement>(null);
  const critical = criticalOf(roll);
  const state = (settled && critical) || undefined;
  const firstSides = roll.dieSides?.[0] ?? roll.sides;
  const modifier = roll.modifier === 0 ? '' : formatModifier(roll.modifier).replace('-', '−');
  const total = String(roll.total);

  useEffect(() => {
    if (!visible) return undefined;
    if (resultOnly) {
      reveal(roll.id);
      return undefined;
    }

    const host = scene.current;
    if (!host) return undefined;
    let cancelled = false;
    let animation: Awaited<ReturnType<typeof import('./dieAnimation').createDieAnimation>>;
    const land = () => {
      if (cancelled) return;
      reveal(roll.id);
      setLanded(true);
    };

    // The renderer is loaded on demand. The textual result also works without it.
    import('./dieAnimation')
      .then(({ createDieAnimation }) => {
        if (cancelled) return null;
        const dice = roll.dice.map((value, index) => ({
          sides: roll.dieSides?.[index] ?? roll.sides,
          value,
          dropped: isDieDropped(roll, index),
        }));
        return createDieAnimation(host, dice, critical, modifierText.current, reduceMotion);
      })
      .then((loaded) => {
        if (cancelled) {
          loaded?.destroy();
          return;
        }
        if (loaded) {
          animation = loaded;
          animation.play(land);
        }
      })
      .catch(land);

    return () => {
      cancelled = true;
      animation?.destroy();
    };
  }, [critical, reduceMotion, resultOnly, reveal, roll, visible]);

  useEffect(() => {
    if (!visible) return undefined;
    const dismiss = () => {
      reveal(roll.id);
      setVisible(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    };
    const timer = settled ? window.setTimeout(dismiss, RESULT_HOLD_MS) : undefined;
    // A click also reaches the page. Enter only dismisses this throw.
    if (!resultOnly && dismissOnClick) window.addEventListener('click', dismiss, true);
    if (!resultOnly) window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('click', dismiss, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [dismissOnClick, resultOnly, reveal, roll.id, settled, visible]);

  if (!visible) return null;

  return (
    <>
      {!resultOnly && (
        <div className="dice-backdrop" data-settled={settled} data-critique={state} aria-hidden="true" />
      )}
      <div
        className="dice-flash"
        data-settled={settled}
        data-critique={state}
        data-still={reduceMotion || undefined}
        data-result-only={resultOnly || undefined}
      >
        {!resultOnly && (
          <>
            <div className="dice-flight" ref={scene} data-sides={firstSides} aria-hidden="true" />
            <div className="dice-flash-label" aria-hidden="true">{flightLabel(roll.label)}</div>
            {modifier && (
              <span
                ref={modifierText}
                className="dice-flight-modifier"
                style={{ fontSize: `clamp(10px, ${48 / modifier.length}vw, 16px)` }}
                aria-hidden="true"
              >
                {modifier}
              </span>
            )}
          </>
        )}
        <div
          className="dice-flash-total"
          style={{ fontSize: `min(clamp(44px, 10vmin, 68px), calc((100vw - 40px) * ${1.5 / total.length}))` }}
          aria-hidden="true"
        >
          {total}
        </div>
        {!roll.inTray && (
          <p role="status" style={VISUALLY_HIDDEN}>
            {settled ? `${t('rollAnnouncement', { label: roll.label, total: roll.total })}${critical ? `, ${t(CRITICAL_LABELS[critical])}` : ''}` : ''}
          </p>
        )}
      </div>
    </>
  );
}
