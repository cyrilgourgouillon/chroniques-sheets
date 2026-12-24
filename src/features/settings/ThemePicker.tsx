import { useId, useState } from 'react';
import { useCollection } from '@/features/collection';
import { DieShape } from '@/features/dice';
import { t } from '@/shared/i18n';
import { openThemes, type Theme } from '@/shared/theme';

/** As many as a line holds. A phone needs two of them. */
const THEMES_IN_LINE = 6;

/**
 * Each theme shows its own colours: the page, and the gem of its d20. Only the line of the current one is there, until
 * the others are asked for. Those to be found are not mentioned.
 */
export default function ThemePicker({ theme, onChange }: { theme: string; onChange: (theme: Theme) => void }) {
  const { found } = useCollection();
  const [isOpen, setIsOpen] = useState(false);
  const id = useId();
  const themes = openThemes(found, theme);
  const place = Math.max(0, themes.findIndex(({ value }) => value === theme));
  // The last line may be short: it is completed with the end of the one before.
  const first = Math.min(place - (place % THEMES_IN_LINE), Math.max(0, themes.length - THEMES_IN_LINE));
  return (
    <>
      <div className="theme-picker" id={id} role="radiogroup" aria-label={t('sheetAppearance')}>
        {(isOpen ? themes : themes.slice(first, first + THEMES_IN_LINE)).map(({ value, labelKey }) => (
          <label key={value} data-theme={value}>
            <input type="radio" name="sheet-theme" checked={theme === value} onChange={() => onChange(value)} />
            <span data-sides={20}><DieShape sides={20} facets /></span>
            <b>{t(labelKey)}</b>
          </label>
        ))}
      </div>
      <button type="button" className="quiet theme-more" aria-expanded={isOpen} aria-controls={id} onClick={() => setIsOpen(!isOpen)}>{t(isOpen ? 'fewerThemes' : 'allThemes')}</button>
    </>
  );
}
