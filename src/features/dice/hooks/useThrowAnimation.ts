import { useEffect, type RefObject } from 'react';
import type { Roll } from '../model/dice';
import type { CardSide, ThrowOptions } from '../scene/diceThrow';

/** Throws the dice of a roll in `scene`. Without WebGL the roll lands at once, on its textual result. */
export function useThrowAnimation(scene: RefObject<HTMLElement | null>, roll: Roll, {
  active, reducedMotion, manual, power, spin, size, set, onLand, onGrab,
}: Omit<ThrowOptions, 'critical'> & { active: boolean; onLand: (cardSide: CardSide) => void; onGrab: () => void }) {
  useEffect(() => {
    const host = scene.current;
    if (!active || !host) return undefined;
    let cancelled = false;
    let animation: ReturnType<typeof import('../scene/diceThrow').createDiceThrow> | undefined;
    const land = (cardSide: CardSide) => { if (!cancelled) onLand(cardSide); };

    import('../scene/diceThrow')
      .then(({ createDiceThrow }) => {
        if (cancelled) return;
        animation = createDiceThrow(host, [...roll.dice, ...(roll.damage?.dice ?? [])], {
          critical: roll.critical, reducedMotion, manual, power, spin, size, set,
        });
        animation.play(land, onGrab);
      })
      .catch((error: unknown) => {
        console.error('The dice could not be drawn.', error);
        land('bottom');
      });

    return () => {
      cancelled = true;
      animation?.destroy();
    };
  }, [scene, roll, active, reducedMotion, manual, power, spin, size, set, onLand, onGrab]);
}
