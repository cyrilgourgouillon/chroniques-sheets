import { t } from '@/shared/i18n';
import { useState } from 'react';
import RollDice from './RollDice';
import { criticalOf } from '../model/dice';
import { useDice } from '../context/DiceContext';
import { useTumble } from '../hooks/useTumble';

const CRITICAL_LABELS = {
  reussite: 'criticalSuccess',
  echec: 'criticalFailure',
} as const;

const CONFETTI_COLUMNS = 18;
const CONFETTI_PIECES = Array.from({ length: 144 }, (_, index) => {
  const row = Math.floor(index / CONFETTI_COLUMNS);
  const column = index % CONFETTI_COLUMNS;
  return {
    left: `${(column * (100 / CONFETTI_COLUMNS) + (row % 2) * 2.8) % 100}%`,
    top: `${-5 + row * 13}%`,
    delay: `${((index * 7) % 6) * 0.035}s`,
    duration: `${3.2 + (index % 5) * 0.12}s`,
    shape: index % 4,
  };
});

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

/**
 * The latest roll, thrown up in the middle of the screen and faded away. Rolls
 * usually start from a bonus far from the tray, so the result comes to the player.
 */
export default function DiceFlash({ reduceMotion = false }) {
  const { lastRoll } = useDice();
  if (!lastRoll) return null;

  // remounting on the roll id is what replays the whole show for an equal result
  return <Toast key={lastRoll.id} roll={lastRoll} reduceMotion={reduceMotion} />;
}

function Toast({ roll, reduceMotion }) {
  const { face, settled } = useTumble(roll, reduceMotion);
  const [visible, setVisible] = useState(true);
  const critical = criticalOf(roll);
  const state = (settled && critical) || undefined;

  if (!visible) return null;

  return (
    <>
      {/* dims the sheet so the result carries the screen */}
      <div className="dice-backdrop" data-critique={state} aria-hidden="true" />
      {settled && critical === 'reussite' && (
        <div className="dice-confetti" data-critique={state} aria-hidden="true">
          {CONFETTI_PIECES.map((piece, index) => (
            <span
              key={index}
              className={`dice-confetti-piece dice-confetti-piece--${piece.shape}`}
              style={{
                left: piece.left,
                top: piece.top,
                animationDelay: piece.delay,
                animationDuration: piece.duration,
              }}
            />
          ))}
        </div>
      )}
      <div
        className={settled ? 'dice-flash' : 'dice-flash tumbling'}
        data-critique={state}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) setVisible(false);
        }}
      >
        {/* the flickering faces are decoration: assistive tech only hears the settled result below */}
        <div aria-hidden="true" style={{ display: 'contents' }}>
          <div className="dice-flash-label">{roll.label}</div>
          <div className="dice-flash-total">{settled ? roll.total : face}</div>
          <RollDice roll={roll} />
          {/* rendered from the start, so settling does not resize the card */}
          {critical && <div className="dice-flash-tag">{t(CRITICAL_LABELS[critical])}</div>}
        </div>
        <p role="status" style={VISUALLY_HIDDEN}>
          {settled ? `${t('rollAnnouncement', { label: roll.label, total: roll.total })}${critical ? `, ${t(CRITICAL_LABELS[critical])}` : ''}` : ''}
        </p>
      </div>
    </>
  );
}
