import { useId, type CSSProperties } from 'react';
import { t, useLanguage } from '@/shared/i18n';
import { PREFERENCE_LIMITS, updatePreferences, usePreferences } from '@/shared/preferences';

const percent = (value: number, language: string) => (value / 100).toLocaleString(language, { style: 'percent' });

/** The mark on the track is 100 %, the normal value. */
export default function PercentSlider({ preference }: { preference: keyof typeof PREFERENCE_LIMITS }) {
  const id = useId();
  const language = useLanguage();
  const value = usePreferences()[preference];
  const { min, max } = PREFERENCE_LIMITS[preference];
  const share = (percentage: number) => (percentage - min) / (max - min);
  return (
    <div className="slider">
      <label htmlFor={id}>{t(preference)}</label>
      <output htmlFor={id} aria-hidden="true">{percent(value, language)}</output>
      <input
        type="range"
        id={id}
        min={min}
        max={max}
        value={value}
        style={{ '--filled': `${share(value) * 100}%`, '--normal': share(100) } as CSSProperties}
        aria-valuetext={percent(value, language)}
        onChange={({ currentTarget }) => updatePreferences({ [preference]: currentTarget.valueAsNumber })}
      />
    </div>
  );
}
