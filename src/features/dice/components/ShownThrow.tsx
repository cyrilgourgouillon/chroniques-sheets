import {
  useEffect, useLayoutEffect, useRef, useState, type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import { t } from '@/shared/i18n';
import { getPreferences } from '@/shared/preferences';
import { prefersStillness } from '@/shared/utils/stillness';
import { useSetColors } from '../hooks/useSetColors';
import { useShowThrow } from '../hooks/useThrowShown';
import { useVisibleViewport } from '../hooks/useVisibleViewport';
import { rollDie } from '../model/dice';
import type { DiceSetId } from '../model/diceSets';
import { everyDieOf } from '../model/everyDie';
import type { CardSide, ThrownDie } from '../scene/diceThrow';
import SetNumber from './SetNumber';
import { CardTitle } from './ThrowResultCard';

const HOLD_MS = 4560;
const STILL_HOLD_MS = 2600;

interface ShownThrowProps {
  set: DiceSetId;
  /** What the card says of this throw. */
  title: string;
  /** What it lands on. Null for the whole set, which lands as it likes. */
  natural?: 1 | 20 | null;
  /** All of these sets throw together, instead of a single one. The total is told, and counts for nothing. */
  company?: readonly DiceSetId[];
  /** Said once the die has turned over onto its 1, for a 20 that was not deserved. */
  caught?: string;
  onEnd: () => void;
}

/** What a die alone is worth here. A whole set only comes to be seen. */
function criticalOf(natural: 1 | 20 | null) {
  if (natural === null) return undefined;
  return natural === 1 ? 'echec' : 'reussite';
}

/** One of each, as they come in their box: seven dice, one of which is a d10 that counts the tens. */
const oneOfEach = (): ThrownDie[] => [
  ...[4, 6, 8, 10, 12, 20].map((sides) => ({ sides, value: rollDie(sides), dropped: false })),
  {
    sides: 10, value: rollDie(10), dropped: false, percentile: 'tens',
  },
];

/** A d20 that lands on its 20, or on its 1, or a whole set, for show: it is written nowhere, neither in the log nor in what the game remembers. */
export default function ShownThrow({
  set, title, natural = 20, company, caught, onEnd,
}: ShownThrowProps) {
  const overlay = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const end = useRef(onEnd);
  end.current = onEnd;
  const [stage, setStage] = useState<'thrown' | 'landed' | 'caught'>('thrown');
  const [side, setSide] = useState<CardSide>('bottom');
  const [isStill] = useState(prefersStillness);
  /** Drawn once and for all: these dice do not change while they are on their way. */
  const [dice] = useState((): ThrownDie[] => {
    if (company) return everyDieOf(company).map((die) => ({ ...die, value: rollDie(die.sides), dropped: false }));
    return natural === null ? oneOfEach() : [{ sides: 20, value: natural, dropped: false }];
  });
  const isCheat = caught !== undefined;
  const isSettled = stage === (isCheat ? 'caught' : 'landed');
  const landed = stage === 'caught' ? 1 : natural;
  const critical = criticalOf(landed);
  const shown = company ? dice.reduce((sum, { value }) => sum + value, 0) : landed;
  const holdTime = isStill ? STILL_HOLD_MS : HOLD_MS;
  const { light, dressCard } = useSetColors(set);

  useVisibleViewport(overlay, true);
  useShowThrow(true);
  // In the top layer, over an open window.
  useLayoutEffect(() => overlay.current?.showPopover?.(), []);

  useEffect(() => {
    let isGone = false;
    let stop = () => {};
    const { diceThrowPower, diceSpinPower, diceSize } = getPreferences();
    const play = async () => {
      const [{ createDiceThrow }, { gatherCompany }] = await Promise.all([import('../scene/diceThrow'), import('../scene/company')]);
      if (isGone || !table.current) return undefined;
      const guests = dice.flatMap(({ sides, from }) => (from ? [{ sides, from }] : []));
      const gathered = guests.length ? await gatherCompany(document.body, guests, () => !isGone) : undefined;
      if (isGone || !table.current) {
        gathered?.leave();
        return undefined;
      }
      const thrown = createDiceThrow(table.current, dice, {
        company: gathered?.company,
        critical: natural && (isCheat || natural === 1 ? 'echec' : 'reussite'),
        reducedMotion: isStill,
        manual: false,
        power: diceThrowPower / 100,
        spin: diceSpinPower / 100,
        size: diceSize / 100,
        set,
        onTurnOver: isCheat ? () => setStage('caught') : undefined,
      });
      stop = () => {
        thrown.destroy();
        gathered?.leave();
      };
      return thrown.play((cardSide) => {
        setSide(cardSide);
        setStage('landed');
      }, () => {});
    };
    play().catch((error: unknown) => {
      console.error('The dice could not be drawn.', error);
      if (isGone) return;
      setStage(isCheat ? 'caught' : 'landed');
    });
    return () => {
      isGone = true;
      stop();
    };
  }, [set, natural, dice, isCheat, isStill]);

  useEffect(() => {
    if (!isSettled) return undefined;
    const timer = window.setTimeout(() => end.current(), holdTime);
    return () => window.clearTimeout(timer);
  }, [isSettled, holdTime]);

  // Whatever is pressed only sends the die away: it does not press what lies under it.
  useEffect(() => {
    const dismiss = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      end.current();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.repeat && ['Enter', 'Escape', ' '].includes(event.key)) dismiss(event);
    };
    window.addEventListener('click', dismiss, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('click', dismiss, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, []);

  return createPortal(
    <div ref={overlay} className="dice-overlay" popover="manual" style={{ '--dice-result-hold': `${holdTime}ms`, ...light } as CSSProperties}>
      <div className="dice-backdrop" data-set={set} data-settled={isSettled} data-critique={isSettled ? critical : undefined} aria-hidden="true" />
      <div className="dice-flash" data-settled={isSettled} data-critique={isSettled ? critical : undefined} data-still={isStill || undefined}>
        <div ref={table} className="dice-flight" data-sides={20} />
        {stage !== 'thrown' && (
          <div key={stage} ref={dressCard} className="dice-flash-result" data-side={side} data-set={set} aria-hidden="true">
            {isSettled && critical && <div className="dice-critical-title"><span>{t(critical === 'echec' ? 'criticalFailureTitle' : 'criticalHitTitle')}</span></div>}
            <div className="result-card">
              <CardTitle set={set}>{stage === 'caught' ? caught : title}</CardTitle>
              {shown !== null && <div className="result-totals"><div><strong className="dice-flash-total"><SetNumber set={set} value={shown} /></strong></div></div>}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
