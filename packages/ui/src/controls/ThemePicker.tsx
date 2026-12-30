import { CLASSIC_THEMES, themeNames, type ClassicTheme } from '../index';

interface ThemePickerProps {
  label: string;
  language: 'fr' | 'en';
  value: ClassicTheme;
  onPick: (theme: ClassicTheme) => void;
}

/** The themes that every application offers, each in its own colours. */
export function ThemePicker({
  label, language, value, onPick,
}: ThemePickerProps) {
  return (
    <details className="themes">
      <summary>
        <strong>{label}</strong>
        {themeNames[value][language]}
        <i data-theme={value} />
      </summary>
      <div role="group" aria-label={label}>
        {CLASSIC_THEMES.map(({ value: theme }) => (
          <button type="button" key={theme} aria-pressed={theme === value} onClick={() => onPick(theme)}>
            <i data-theme={theme} />
            {themeNames[theme][language]}
          </button>
        ))}
      </div>
    </details>
  );
}
