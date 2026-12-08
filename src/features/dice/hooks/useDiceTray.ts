import {
  useCallback, useMemo, useRef, useState,
} from 'react';
import { rollCheck, rollDice as rollPlainDice, rollExpression as rollTyped } from '../model/dice';

const LOG_LENGTH = 10;
type CriticalPreview = ReturnType<typeof rollPlainDice> & { id: number };

/**
 * The dice tray: the latest roll and a short history.
 *
 * Rolls are deliberately not part of the sheet — they are not character data,
 * so they are neither saved nor exported, and a reload starts a fresh table.
 */
export function useDiceTray() {
  const [{ log, pendingId, preview }, setHistory] = useState({
    log: [], pendingId: null, preview: null as CriticalPreview | null,
  });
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
      preview: null,
    }));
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

  const previewCritical = useCallback((value: 1 | 20) => {
    sequence.current += 1;
    const entry = {
      id: sequence.current,
      label: '1d20',
      sides: 20,
      dice: [value],
      kept: [value],
      modifier: 0,
      total: value,
    };
    setHistory((current) => ({ ...current, pendingId: null, preview: entry }));
  }, []);

  const reveal = useCallback((id) => {
    setHistory((current) => (current.pendingId === id ? { ...current, pendingId: null } : current));
  }, []);

  const clear = useCallback(() => setHistory({ log: [], pendingId: null, preview: null }), []);

  return useMemo(
    () => ({
      log: pendingId === null ? log : log.slice(1),
      lastRoll: preview || log[0] || null,
      rolling: pendingId !== null,
      reveal,
      roll,
      rollDice,
      rollExpression,
      reroll,
      previewCritical,
      clear,
    }),
    [log, pendingId, preview, reveal, roll, rollDice, rollExpression, reroll, previewCritical, clear],
  );
}
