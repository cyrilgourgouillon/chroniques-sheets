import {
  useCallback, useMemo, useRef, useState,
} from 'react';
import { DEFAULT_DICE_SET, type DiceSetId } from '@chroniques/dice-3d';
import {
  checkRequest, expressionRequest, performRoll, type ExpressionOptions, type Roll, type RollMode, type RollRequest, withSecondD20, type ForgottenMode, withReroll,
} from '@chroniques/dice-core';

const LOG_LENGTH = 10;

export interface LoggedRoll extends Roll {
  id: number;
  /** Rolled from the tray, which then announces the result itself. */
  inTray: boolean;
  isFinal?: boolean;
  /** The roll that it completes, which leaves the history once this one has landed. */
  replaces?: number;
  /** The roll whose dice are still on the table: one of them is thrown again, among the others. */
  table?: number;
}

interface ThrowOptions {
  inTray?: boolean;
  /** The total changes the sheet: once it is read, it is too late for a second d20. */
  isFinal?: boolean;
  /** Runs once the player has seen the result. Never runs for a throw that is cancelled. */
  onReveal?: (roll: Roll) => void;
}

interface AwaitedRoll {
  id: number;
  notify: () => void;
}

interface TrayHistory {
  log: LoggedRoll[];
  /** Keep the material of the most recent result, including a randomly chosen set. */
  lastSet: DiceSetId;
  /** The roll in the air, hidden from the history until it lands. */
  pendingId: number | null;
  displayId: number | null;
  /** The last roll whose dice left the hand of the player, not kept with the roll: it is only known once it has landed. */
  thrownByHand: number | null;
}

const EMPTY_HISTORY: TrayHistory = {
  log: [], lastSet: DEFAULT_DICE_SET, pendingId: null, displayId: null, thrownByHand: null,
};

/**
 * The dice tray: the latest roll and a short history.
 *
 * Rolls are deliberately not part of the sheet — they are not character data,
 * so they are neither saved nor exported, and a reload starts a fresh table.
 */
export function useDiceTray() {
  const [{
    log, lastSet, pendingId, displayId, thrownByHand,
  }, setHistory] = useState(EMPTY_HISTORY);
  const sequence = useRef(0);
  const awaited = useRef<AwaitedRoll | null>(null);

  const settle = useCallback((id?: number) => {
    const { current } = awaited;
    if (!current || (id !== undefined && current.id !== id)) return;
    awaited.current = null;
    current.notify();
  }, []);

  const cast = useCallback((entry: Omit<LoggedRoll, 'id'>, onReveal?: ThrowOptions['onReveal']) => {
    // A new throw interrupts the previous one, whose dice were already cast.
    settle();
    sequence.current += 1;
    const id = sequence.current;
    if (onReveal) awaited.current = { id, notify: () => onReveal(entry) };
    setHistory((current) => ({
      ...current,
      log: [{ ...entry, id }, ...current.log].slice(0, LOG_LENGTH + 1),
      pendingId: id,
      displayId: id,
    }));
  }, [settle]);

  const roll = useCallback((request: RollRequest, { inTray = false, isFinal, onReveal }: ThrowOptions = {}) => {
    cast({ ...performRoll(request), inTray, isFinal }, onReveal);
  }, [cast]);

  /** What the roll has cost is already paid. */
  const addD20 = useCallback((known: LoggedRoll, mode: ForgottenMode) => {
    cast({ ...withSecondD20(known, mode), inTray: known.inTray, replaces: known.id });
  }, [cast]);

  /**
   * One of the dice, counted from those of the attack: among the others when they are still on the table, or on its own.
   * What the roll has cost is already paid as well.
   */
  const rerollDie = useCallback((known: LoggedRoll, place: number, isOnTable = false) => {
    cast({
      ...withReroll(known, place), inTray: known.inTray, replaces: known.id, table: isOnTable ? known.table ?? known.id : undefined,
    });
  }, [cast]);

  const rollCheck = useCallback((label: string, bonus: number, mode?: RollMode, options?: ThrowOptions) => {
    roll(checkRequest(label, bonus, mode), options);
  }, [roll]);

  const rollExpression = useCallback((input: string, {
    inTray, isFinal, onReveal, ...options
  }: ExpressionOptions & ThrowOptions = {}) => {
    const request = expressionRequest(input, options);
    if (request) roll(request, { inTray, isFinal, onReveal });
  }, [roll]);

  const reveal = useCallback((id: number, set: DiceSetId, isByHand = false) => {
    setHistory((current) => (current.pendingId === id ? {
      ...current,
      lastSet: set,
      // Not before: giving up the throw brings the first roll back.
      log: current.log.filter(({ id: known }) => current.log.every(({ replaces }) => replaces !== known)).slice(0, LOG_LENGTH),
      pendingId: null,
      thrownByHand: isByHand ? id : current.thrownByHand,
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
      lastSet,
      lastRoll: displayId !== null && displayId === log[0]?.id ? log[0] : null,
      rolling: pendingId !== null,
      thrownByHand,
      reveal,
      cancel,
      roll,
      rollCheck,
      rollExpression,
      addD20,
      rerollDie,
      clear,
    }),
    [log, lastSet, pendingId, displayId, thrownByHand, reveal, cancel, roll, rollCheck, rollExpression, addD20, rerollDie, clear],
  );
}
