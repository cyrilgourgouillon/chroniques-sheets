import {
  useCallback, useMemo, useRef, useState,
} from 'react';
import {
  checkRequest, expressionRequest, performRoll, type ExpressionOptions, type Roll, type RollMode, type RollRequest,
} from '../model/dice';

const LOG_LENGTH = 10;

export interface LoggedRoll extends Roll {
  id: number;
  /** Rolled from the tray, which then announces the result itself. */
  inTray: boolean;
}

interface ThrowOptions {
  inTray?: boolean;
  /** Runs once the player has seen the result. Never runs for a throw that is cancelled. */
  onReveal?: (roll: Roll) => void;
}

interface AwaitedRoll {
  id: number;
  notify: () => void;
}

interface TrayHistory {
  log: LoggedRoll[];
  /** The roll in the air, hidden from the history until it lands. */
  pendingId: number | null;
  displayId: number | null;
  /** The last roll whose dice left the hand of the player, not kept with the roll: it is only known once it has landed. */
  thrownByHand: number | null;
}

const EMPTY_HISTORY: TrayHistory = {
  log: [], pendingId: null, displayId: null, thrownByHand: null,
};

/**
 * The dice tray: the latest roll and a short history.
 *
 * Rolls are deliberately not part of the sheet — they are not character data,
 * so they are neither saved nor exported, and a reload starts a fresh table.
 */
export function useDiceTray() {
  const [{
    log, pendingId, displayId, thrownByHand,
  }, setHistory] = useState(EMPTY_HISTORY);
  const sequence = useRef(0);
  const awaited = useRef<AwaitedRoll | null>(null);

  const settle = useCallback((id?: number) => {
    const { current } = awaited;
    if (!current || (id !== undefined && current.id !== id)) return;
    awaited.current = null;
    current.notify();
  }, []);

  const roll = useCallback((request: RollRequest, { inTray = false, onReveal }: ThrowOptions = {}) => {
    // A new throw interrupts the previous one, whose dice were already cast.
    settle();
    sequence.current += 1;
    const id = sequence.current;
    const entry: LoggedRoll = { ...performRoll(request), id, inTray };
    if (onReveal) awaited.current = { id, notify: () => onReveal(entry) };
    setHistory((current) => ({
      ...current,
      log: [entry, ...current.log].slice(0, LOG_LENGTH + 1),
      pendingId: id,
      displayId: id,
    }));
  }, [settle]);

  const rollCheck = useCallback((label: string, bonus: number, mode?: RollMode, options?: ThrowOptions) => {
    roll(checkRequest(label, bonus, mode), options);
  }, [roll]);

  const rollExpression = useCallback((input: string, { inTray, onReveal, ...options }: ExpressionOptions & ThrowOptions = {}) => {
    const request = expressionRequest(input, options);
    if (request) roll(request, { inTray, onReveal });
  }, [roll]);

  const reveal = useCallback((id: number, isByHand = false) => {
    setHistory((current) => (current.pendingId === id ? {
      ...current, log: current.log.slice(0, LOG_LENGTH), pendingId: null, thrownByHand: isByHand ? id : current.thrownByHand,
    } : current));
    settle(id);
  }, [settle]);

  const cancel = useCallback((id: number) => {
    if (awaited.current?.id === id) awaited.current = null;
    setHistory((current) => (current.pendingId === id
      ? {
        ...current, log: current.log.slice(1), pendingId: null, displayId: null,
      } : current));
  }, []);

  const clear = useCallback(() => {
    settle();
    setHistory(EMPTY_HISTORY);
  }, [settle]);

  return useMemo(
    () => ({
      log: pendingId === null ? log : log.slice(1),
      lastRoll: displayId !== null && displayId === log[0]?.id ? log[0] : null,
      rolling: pendingId !== null,
      thrownByHand,
      reveal,
      cancel,
      roll,
      rollCheck,
      rollExpression,
      clear,
    }),
    [log, pendingId, displayId, thrownByHand, reveal, cancel, roll, rollCheck, rollExpression, clear],
  );
}
