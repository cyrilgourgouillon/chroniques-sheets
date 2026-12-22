import {
  DICE_TYPES, DieButton, followUpLabel, NextRollPicker, useDice, useNextRoll, type RollMode,
} from '@/features/dice';
import { usePageKeys } from '@/shared/hooks/usePageKeys';
import { t } from '@/shared/i18n';
import Icon from '@/shared/ui/common/Icon';

const MODE_KEYS: Record<string, RollMode | undefined> = { v: 'avantage', x: 'desavantage' };

/** Always at hand while the page scrolls: how the next d20 falls, bare dice, and what was just rolled. */
export default function SummaryActionBar() {
  const {
    log, rolling, roll, rollExpression,
  } = useDice();
  const next = useNextRoll();
  usePageKeys(({ key }) => {
    const mode = MODE_KEYS[key.toLowerCase()];
    if (mode) next?.setMode(next.mode === mode ? 'normal' : mode);
  });
  const lastRoll = rolling ? undefined : log[0];
  const throwDie = (sides: number) => {
    const isD20 = sides === 20;
    rollExpression(`1d${sides}`, { mode: isD20 ? next?.mode : 'normal' });
    if (isD20) next?.setMode('normal');
  };

  return (
    <section className="summary-action-bar" aria-label={t('combatDiceBar')}>
      <NextRollPicker />
      <div className="summary-quick-dice">
        {DICE_TYPES.map(({ sides, shape }) => (
          <DieButton key={sides} sides={sides} shape={shape} onClick={() => throwDie(sides)} />
        ))}
      </div>
      {lastRoll && (
        <div className="summary-last-roll" data-critique={lastRoll.critical ?? undefined}>
          <span>{lastRoll.request.label}</span>
          <strong>{lastRoll.total}</strong>
          {lastRoll.damage && (
            <>
              <span>{t('damage')}</span>
              <strong>{lastRoll.damage.total}</strong>
            </>
          )}
          <button type="button" className="roll-chip" aria-label={t('diceReroll')} title={t('diceReroll')} onClick={() => roll(lastRoll.request)}>
            <Icon name="reroll" />
          </button>
          {lastRoll.followUp && (
            <button type="button" className="roll-chip roll-chip--both" onClick={() => { if (lastRoll.followUp) roll(lastRoll.followUp); }}>
              <span>{followUpLabel(lastRoll)}</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
