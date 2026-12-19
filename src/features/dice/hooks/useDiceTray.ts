import {
  useCallback, useMemo, useRef, useState,
} from 'react';
import { rollCheck, rollDice as rollPlainDice, rollExpression as rollTyped } from '../model/dice';

const LOG_LENGTH = 10;

/**
 * The dice tray: the latest roll and a short history.
 *
 * Rolls are deliberately not part of the sheet — they are not character data,
 * so they are neither saved nor exported, and a reload starts a fresh table.
 */
export function useDiceTray() {
  const [{ log, pendingId }, setHistory] = useState({ log: [], pendingId: null });
  const sequence = useRef(0);

  const record = useCallback((generate, inTray = false) => {
    const roll = generate();
    if (!roll) return null;
    sequence.current += 1;
    const id = sequence.current;
    const entry = {
      ...roll, inTray, generate, id,
    };
    setHistory((current) => ({
      log: [entry, ...current.log].slice(0, LOG_LENGTH),
      pendingId: id,
    }));
    return roll;
  }, []);

  const roll = useCallback(
    (label, bonus, mode = 'normal') => record(() => rollCheck({ label, bonus, mode })),
    [record],
  );

  const rollDice = useCallback((sides) => record(() => rollPlainDice(sides), true), [record]);

  const rollExpression = useCallback(
    (input, label, { inTray = false, doubleDice = false } = {}) => (
      record(() => rollTyped(input, label, { doubleDice }), inTray)
    ),
    [record],
  );
  const reroll = useCallback((previous) => record(previous.generate, true), [record]);

  const reveal = useCallback((id) => {
    setHistory((current) => (current.pendingId === id ? { ...current, pendingId: null } : current));
  }, []);

  const clear = useCallback(() => setHistory({ log: [], pendingId: null }), []);

  return useMemo(
    () => ({
      log: pendingId === null ? log : log.slice(1),
      lastRoll: log[0] || null,
      rolling: pendingId !== null,
      reveal,
      roll,
      rollDice,
      rollExpression,
      reroll,
      clear,
    }),
    [log, pendingId, reveal, roll, rollDice, rollExpression, reroll, clear],
  );
}
