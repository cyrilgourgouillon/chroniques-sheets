import { useCallback, useMemo, useState } from 'react';
import { rollCheck, rollDice as rollPlainDice, rollExpression as rollTyped } from '../model/dice';

const LOG_LENGTH = 10;

/**
 * The dice tray: the latest roll and a short history.
 *
 * Rolls are deliberately not part of the sheet — they are not character data,
 * so they are neither saved nor exported, and a reload starts a fresh table.
 */
export function useDiceTray() {
  const [log, setLog] = useState([]);

  const record = useCallback((generate, inTray = false) => {
    const roll = generate();
    if (!roll) return null;
    // the id lets the flash animation replay even for an identical result
    setLog((current) => [
      {
        ...roll, inTray, generate, id: (current[0]?.id ?? 0) + 1,
      },
      ...current,
    ].slice(0, LOG_LENGTH));
    return roll;
  }, []);

  const roll = useCallback(
    (label, bonus, mode = 'normal') => record(() => rollCheck({ label, bonus, mode })),
    [record],
  );

  const rollDice = useCallback((sides) => record(() => rollPlainDice(sides), true), [record]);

  const rollExpression = useCallback(
    (input, label, { inTray = false } = {}) => record(() => rollTyped(input, label), inTray),
    [record],
  );
  const reroll = useCallback((previous) => record(previous.generate, true), [record]);

  const clear = useCallback(() => setLog([]), []);

  return useMemo(
    () => ({
      log, lastRoll: log[0] || null, roll, rollDice, rollExpression, reroll, clear,
    }),
    [log, roll, rollDice, rollExpression, reroll, clear],
  );
}
