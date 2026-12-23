import { useId, type CSSProperties } from 'react';
import Modal from '@/shared/ui/common/Modal';
import { Choice, Section, Switch } from '@/shared/ui/fields/Fields';
import { DiceSetPicker } from '@/features/collection';
import { LayoutThumbnail, type PageColumns } from '@/features/layout';
import {
  DieShape, diceSetOf, drawOtherDice, hasRandomDice, TriumphButton,
} from '@/features/dice';
import { PREFERENCE_LIMITS, updatePreferences, usePreferences } from '@/shared/preferences';
import { setLanguage, t, useLanguage } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { THEMES, type Theme } from './data/themes';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenLayout: () => void;
  columns: PageColumns;
  openAtDice?: boolean;
  theme: string;
  onThemeChange: (theme: Theme) => void;
}

const percent = (value: number, language: string) => (value / 100).toLocaleString(language, { style: 'percent' });

/** Each theme shows its own colours: the page, and the gem of its d20. */
function ThemePicker({ theme, onChange }: { theme: string; onChange: (theme: Theme) => void }) {
  return (
    <div className="theme-picker" role="radiogroup" aria-label={t('sheetAppearance')}>
      {THEMES.map(({ value, labelKey }) => (
        <label key={value} data-theme={value}>
          <input type="radio" name="sheet-theme" checked={theme === value} onChange={() => onChange(value)} />
          <span data-sides={20}><DieShape sides={20} facets /></span>
          <b>{t(labelKey)}</b>
        </label>
      ))}
    </div>
  );
}

/** The mark on the track is 100 %, the normal value. */
function PercentSlider({ preference }: { preference: keyof typeof PREFERENCE_LIMITS }) {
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

export default function SettingsModal({
  isOpen,
  onClose,
  onOpenLayout,
  columns,
  openAtDice = false,
  theme,
  onThemeChange,
}: SettingsModalProps) {
  const { data } = useSheet();
  const preferences = usePreferences();
  const language = useLanguage();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('sheetSettings')}
      closeLabel={t('closeSettings')}
      className="app-modal--settings"
      initialFocus={openAtDice ? '#settings-dice' : undefined}
      scrollToInitialFocus={openAtDice}
    >
      <Section title={t('sheetAppearance')}>
        <ThemePicker theme={theme} onChange={onThemeChange} />
      </Section>

      <Section title={t('display')}>
        <div className="line">
          <span className="line-label">{t('language')}</span>
          <Choice
            label={t('language')}
            value={language}
            options={[{ value: 'fr', label: t('french') }, { value: 'en', label: t('english') }]}
            onPick={(value) => setLanguage(value === 'en' ? 'en' : 'fr')}
          />
        </div>
        <Switch label={t('reduceMotion')} hint={t('reduceMotionHint')} checked={preferences.reduceMotion} onChange={(reduceMotion) => updatePreferences({ reduceMotion })} />
      </Section>

      <Section id="settings-dice" title={t('diceRoller')}>
        {isOpen && <DiceSetPicker />}
        <TriumphButton set={hasRandomDice(data) ? drawOtherDice : diceSetOf(data)} />
        <Switch label={t('criticalEffects')} hint={t('criticalEffectsHint')} checked={preferences.criticalEffects} onChange={(criticalEffects) => updatePreferences({ criticalEffects })} />
        <PercentSlider preference="diceSize" />
        <Switch label={t('manualDiceThrow')} hint={t('manualDiceThrowHint')} checked={preferences.manualDiceThrow} onChange={(manualDiceThrow) => updatePreferences({ manualDiceThrow })} />
        {!preferences.manualDiceThrow && (
          <>
            <PercentSlider preference="diceThrowPower" />
            <PercentSlider preference="diceSpinPower" />
          </>
        )}
        <Switch label={t('dismissDiceOnClick')} hint={t('dismissDiceOnClickHint')} checked={preferences.dismissDiceOnClick} onChange={(dismissDiceOnClick) => updatePreferences({ dismissDiceOnClick })} />
      </Section>

      <button type="button" className="ask layout-open" onClick={onOpenLayout}>
        <LayoutThumbnail columns={columns} />
        <span>
          <strong>{t('arrangePanels')}</strong>
          <small>{t('arrangePanelsSummary')}</small>
        </span>
      </button>

      <footer className="app-modal-foot">
        <p className="hint">{t('autosaveNotice')}</p>
        <button type="button" className="primary" onClick={onClose}>{t('done')}</button>
      </footer>
    </Modal>
  );
}
