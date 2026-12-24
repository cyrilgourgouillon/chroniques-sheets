import type { CSSProperties } from 'react';
import {
  D20_COLOR_FIELD, D20_COLORS, d20ColorOf, DieShape, diceSetOf, hasRandomDice, keepsItsD20, type D20Color,
} from '@/features/dice';
import { GEMS } from '@/features/dice/model/gems';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';

/** The colour that each choice shows. That of the set depends on the dice: `Settings.css` gives it all of them. */
const shownColor = (color: D20Color) => {
  if (color === 'set') return undefined;
  return { '--die': color === 'theme' ? 'var(--stone)' : GEMS[color].ramp[2] } as CSSProperties;
};
const nameOf = (color: D20Color) => t(color === 'set' ? 'diceSet' : color);

/** What the d20 of the character is dyed with. The photographs of the sets follow. */
export default function D20ColorPicker() {
  const { data, update } = useSheet();
  const chosen = d20ColorOf(data);
  const isSun = !hasRandomDice(data) && keepsItsD20(diceSetOf(data));
  return (
    <div className="gem-picker" role="radiogroup" aria-label={t('d20Color')} aria-describedby="d20-color-hint" data-sun={isSun || undefined}>
      <div>
        {D20_COLORS.map((color) => (
          <label key={color} data-color={color}>
            <input type="radio" name="d20-color" checked={chosen === color} disabled={isSun} onChange={() => update(D20_COLOR_FIELD, color)} />
            <span style={shownColor(color)}><DieShape sides={20} facets /></span>
            <b>{nameOf(color)}</b>
          </label>
        ))}
      </div>
      <p className="hint" id="d20-color-hint">{t(isSun ? 'd20ColorSun' : 'd20ColorHint')}</p>
    </div>
  );
}
