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

  const record = useCallback((roll) => {
    if (!roll) return null;
    // the id lets the flash animation replay even for an identical result
    setLog((current) => [{ ...roll, id: (current[0]?.id ?? 0) + 1 }, ...current].slice(0, LOG_LENGTH));
    return roll;
  }, []);

  const roll = useCallback(
    (label, bonus, mode = 'normal') => record(rollCheck({ label, bonus, mode })),
    [record],
  );

  const rollDice = useCallback((sides, count) => record(rollPlainDice(sides, count)), [record]);

  const rollExpression = useCallback((input, label) => record(rollTyped(input, label)), [record]);

  const clear = useCallback(() => setLog([]), []);

  return useMemo(
    () => ({
      log, lastRoll: log[0] || null, roll, rollDice, rollExpression, clear,
    }),
    [log, roll, rollDice, rollExpression, clear],
  );
}
