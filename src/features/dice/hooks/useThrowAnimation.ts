import { useEffect, type RefObject } from 'react';
import { thrownDice, type Roll } from '../model/dice';
import { diceSetNamed } from '../model/diceSets';
import type { CardSide, ThrowOptions } from '../scene/diceThrow';

/** Throws the dice of a roll in `scene`. Without animation, or without WebGL, the roll lands at once on its textual result. */
export function useThrowAnimation(scene: RefObject<HTMLElement | null>, roll: Roll, {
  active, isAnimated, effects, reducedMotion, manual, power, spin, size, set, hasConjunction, onLand, onGrab, onRitualEnd,
}: Omit<ThrowOptions, 'critical' | 'onTurnOver'> & { active: boolean; isAnimated: boolean; effects: boolean; onLand: (cardSide: CardSide) => void; onGrab: () => void }) {
  useEffect(() => {
    if (active && !isAnimated) onLand('bottom');
    const host = scene.current;
    if (!active || !isAnimated || !host) return undefined;
    let cancelled = false;
    let animation: ReturnType<typeof import('../scene/diceThrow').createDiceThrow> | undefined;
    const land = (cardSide: CardSide) => { if (!cancelled) onLand(cardSide); };
    // The one that joins a first d20 is the second of the two, where they are not alike.
    const isSecond = roll.completes && diceSetNamed(set).second ? true : undefined;
    const dice = thrownDice(roll).map((die, index) => (isSecond && !index ? { ...die, isSecond } : die));

    import('../scene/diceThrow')
      .then(({ createDiceThrow }) => {
        if (cancelled) return undefined;
        animation = createDiceThrow(host, dice, {
          critical: effects ? roll.critical : null, reducedMotion, manual, power, spin, size, set, hasConjunction, onRitualEnd,
        });
        return animation.play(land, onGrab);
      })
      .catch((error: unknown) => {
        console.error('The dice could not be drawn.', error);
        land('bottom');
      });

    return () => {
      cancelled = true;
      animation?.destroy();
    };
  }, [scene, roll, active, isAnimated, effects, reducedMotion, manual, power, spin, size, set, hasConjunction, onLand, onGrab, onRitualEnd]);
}
