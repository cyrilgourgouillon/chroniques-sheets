import { useCallback, useState, type CSSProperties } from 'react';
import type { DiceSetId } from '../model/diceSets';
import { DISASTER_GLOOM } from '../model/disasterGloom';
import { tintOf } from '../model/dye';
import { recolored } from '../model/tint';
import { TRIUMPH_LIGHT } from '../model/triumphLight';

/** What the card of a set may write its colours in: see `ThrowResultCard.css`. A natural 1 keeps its own ink, to be told from the rest. */
const INKS = ['--ink', '--ink-light', '--border', '--yellow', '--glint', '--card-line', '--card-edge', '--card-paper', '--card-band', '--card-title', '--card-note', '--card-total', '--card-die', '--card-triumph'];

/** The light around the dice and the card of their result, in the colour that was asked for the whole set. */
export function useSetColors(set: DiceSetId) {
  const [tint] = useState(() => tintOf(set, getComputedStyle(document.body).getPropertyValue('--dice-tint').trim()));
  const gloom = DISASTER_GLOOM[set];
  const light = { '--triumph': recolored(TRIUMPH_LIGHT[set], tint), '--gloom': gloom && recolored(gloom, tint) } as CSSProperties;
  /** The styles say what the card is made of. Read from there before it shows, rather than written twice. */
  const dressCard = useCallback((card: HTMLElement | null) => {
    if (!card || !tint) return;
    // What was dressed already goes back to its own colours first: a tint on top of another would be a third one.
    INKS.forEach((ink) => card.style.removeProperty(ink));
    const styles = getComputedStyle(card);
    INKS.map((ink) => [ink, styles.getPropertyValue(ink)] as const)
      .forEach(([ink, written]) => { if (written) card.style.setProperty(ink, recolored(written, tint)); });
  }, [tint]);
  return { light, dressCard };
}
