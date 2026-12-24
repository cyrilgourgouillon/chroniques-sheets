import type { CSSProperties } from 'react';
import {
  D20_COLOR_FIELD, D20_COLORS, d20ColorOf, diceColorOf, DieShape, diceSetOf, hasOneColor, hasRandomDice, keepsItsD20, swatchOf, type D20Color, type DiceSetId,
} from '@/features/dice';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';

/** When each die of the set has its own colour, `Settings.css` gives all of them to that choice. */
const shownColor = (color: D20Color, whole: DiceSetId | null) => {
  const swatch = swatchOf(color, whole);
  return swatch ? { '--die': swatch } as CSSProperties : undefined;
};

/** What the d20 of the character is dyed with, or all the dice of a set that has a single colour. The photographs of the sets follow. */
export default function D20ColorPicker() {
  const { data, update } = useSheet();
  const isRandom = hasRandomDice(data);
  const set = isRandom ? null : diceSetOf(data);
  const whole = set && hasOneColor(set) ? set : null;
  const chosen = set ? diceColorOf(data, set) : d20ColorOf(data);
  const isSun = set !== null && keepsItsD20(set);
  const nameOf = (color: D20Color) => {
    if (color !== 'set') return t(color);
    return t(whole ? 'ownColor' : 'diceSet');
  };
  let hint: 'd20ColorSun' | 'diceColorHint' | 'randomColorHint' | 'd20ColorHint' = 'd20ColorHint';
  if (isSun) hint = 'd20ColorSun';
  else if (whole) hint = 'diceColorHint';
  else if (isRandom) hint = 'randomColorHint';
  return (
    <div className="gem-picker" role="radiogroup" aria-label={t(whole ? 'diceColor' : 'd20Color')} aria-describedby="d20-color-hint" data-sun={isSun || undefined} data-whole={whole ? true : undefined}>
      <div>
        {D20_COLORS.map((color) => (
          <label key={color} data-color={color}>
            <input type="radio" name="d20-color" checked={chosen === color} disabled={isSun} onChange={() => update(D20_COLOR_FIELD, color)} />
            <span style={shownColor(color, whole)}><DieShape sides={20} facets /></span>
            <b>{nameOf(color)}</b>
          </label>
        ))}
      </div>
      <p className="hint" id="d20-color-hint">{t(hint)}</p>
    </div>
  );
}
