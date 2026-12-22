import Modal from '@/shared/ui/common/Modal';
import { useSheet } from '@/shared/sheet/SheetContext';
import { DICE_MOTION_SLIDER_MAX, diceMotionFromPosition, diceMotionToPosition } from '@/features/dice';
import { PREFERENCE_LIMITS, updatePreferences, usePreferences } from '@/shared/preferences';
import { COMBAT_SUMMARY_BLOCKS, readCombatSummaryLayout } from '@/shared/sheet/combatSummaryLayout';
import { DEFAULT_TEXTAREA_MODE } from '@/shared/sheet/model';
import { useTileLayout } from '@/shared/hooks/useTileLayout';
import { setLanguage, t, useLanguage } from '@/shared/i18n';
import { THEMES, type Theme } from './data/themes';
import LayoutThumbnail from './layout/LayoutThumbnail';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenLayout: () => void;
  openAtDice?: boolean;
  theme: string;
  onThemeChange: (theme: Theme) => void;
}

const MOTION_SLIDER = {
  min: 0,
  max: DICE_MOTION_SLIDER_MAX,
  toPosition: diceMotionToPosition,
  fromPosition: diceMotionFromPosition,
};
const samePosition = (value: number) => value;
const DICE_SLIDERS = [
  { preference: 'diceThrowPower', ...MOTION_SLIDER },
  { preference: 'diceSpinPower', ...MOTION_SLIDER },
  {
    preference: 'diceSize', ...PREFERENCE_LIMITS.diceSize, toPosition: samePosition, fromPosition: samePosition,
  },
] as const;

function isTheme(value: string): value is Theme {
  return THEMES.some(({ value: theme }) => theme === value);
}

export default function SettingsModal({
  isOpen,
  onClose,
  onOpenLayout,
  openAtDice = false,
  theme,
  onThemeChange,
}: SettingsModalProps) {
  const { data, update, apply } = useSheet();
  const preferences = usePreferences();
  const language = useLanguage();
  const layout = useTileLayout();
  const summaryLayout = readCombatSummaryLayout(data.combat_summary_layout);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('sheetSettings')}
      eyebrow={t('chronicles')}
      closeLabel={t('closeSettings')}
      className={openAtDice ? 'app-modal--settings app-modal--dice-settings' : 'app-modal--settings'}
      initialFocus={openAtDice ? '#settings-dice-title' : undefined}
      scrollToInitialFocus={openAtDice}
    >
      <section className="settings-section" aria-labelledby="settings-display-title">
        <h3 id="settings-display-title">{t('display')}</h3>
        <label className="settings-theme-picker">
          <span>{t('language')}</span>
          <select value={language} onChange={(event) => setLanguage(event.target.value === 'en' ? 'en' : 'fr')}>
            <option value="fr">{t('french')}</option>
            <option value="en">{t('english')}</option>
          </select>
        </label>
        <label className="settings-theme-picker">
          <span>{t('sheetAppearance')}</span>
          <select
            value={theme}
            onChange={(event) => {
              if (isTheme(event.target.value)) onThemeChange(event.target.value);
            }}
          >
            {THEMES.map(({ value, labelKey }) => <option key={value} value={value}>{t(labelKey)}</option>)}
          </select>
        </label>
        <label className="settings-theme-picker">
          <span>{t('defaultDisplayMode')}</span>
          <select
            value={data.textarea_mode === 'visual' ? 'visual' : DEFAULT_TEXTAREA_MODE}
            onChange={(event) => {
              if (event.target.value === 'edit' || event.target.value === 'visual') {
                update('textarea_mode', event.target.value);
              }
            }}
          >
            <option value="edit">{t('edit')}</option>
            <option value="visual">{t('previewMarkdown')}</option>
          </select>
        </label>
        <label className="settings-motion-toggle">
          <input
            type="checkbox"
            checked={preferences.reduceMotion}
            onChange={(event) => updatePreferences({ reduceMotion: event.target.checked })}
          />
          <span>{t('reduceMotion')}</span>
        </label>
        <p className="settings-motion-description">{t('reduceMotionHint')}</p>
        <fieldset className="settings-compact">
          <legend>{t('compactDisplay')}</legend>
          <label className="settings-compact-toggle">
            <input
              type="checkbox"
              checked={data.compact_weapons === 'true'}
              onChange={(event) => update('compact_weapons', event.target.checked ? 'true' : 'false')}
            />
            <span>{t('weapons')}</span>
          </label>
          <label className="settings-compact-toggle">
            <input
              type="checkbox"
              checked={data.compact_spells === 'true'}
              onChange={(event) => update('compact_spells', event.target.checked ? 'true' : 'false')}
            />
            <span>{t('cantripsAndPreparedSpells')}</span>
          </label>
        </fieldset>
      </section>

      <section className="settings-section" aria-labelledby="settings-dice-title">
        <h3 id="settings-dice-title" tabIndex={-1}>{t('diceRoller')}</h3>
        {DICE_SLIDERS.map(({
          preference, min, max, toPosition, fromPosition,
        }) => {
          const value = preferences[preference];
          const id = `settings-${preference}`;
          return (
            <div className="settings-dice-slider" key={preference}>
              <label htmlFor={id}>{t(preference)}</label>
              <output htmlFor={id} aria-hidden="true">{`${value}%`}</output>
              <input
                type="range"
                id={id}
                min={min}
                max={max}
                value={toPosition(value)}
                aria-valuetext={`${value}%`}
                onChange={({ currentTarget }) => {
                  updatePreferences({ [preference]: fromPosition(currentTarget.valueAsNumber) });
                }}
              />
            </div>
          );
        })}
        <label className="settings-motion-toggle">
          <input
            type="checkbox"
            checked={preferences.manualDiceThrow}
            onChange={(event) => updatePreferences({ manualDiceThrow: event.target.checked })}
            aria-describedby="settings-dice-manual-hint"
          />
          <span>{t('manualDiceThrow')}</span>
        </label>
        <p id="settings-dice-manual-hint" className="settings-motion-description">{t('manualDiceThrowHint')}</p>
        <label className="settings-motion-toggle">
          <input
            type="checkbox"
            checked={preferences.dismissDiceOnClick}
            onChange={(event) => updatePreferences({ dismissDiceOnClick: event.target.checked })}
            aria-describedby="settings-dice-dismiss-hint"
          />
          <span>{t('dismissDiceOnClick')}</span>
        </label>
        <p id="settings-dice-dismiss-hint" className="settings-motion-description">{t('dismissDiceOnClickHint')}</p>
      </section>

      <section className="settings-section" aria-labelledby="settings-layout-title">
        <h3 id="settings-layout-title">{t('panelLayout')}</h3>
        <button type="button" className="sheet-button layout-open" onClick={onOpenLayout}>
          <LayoutThumbnail layout={layout} />
          <span>
            <strong>{t('arrangePanels')}</strong>
            <small>{t('arrangePanelsSummary')}</small>
          </span>
        </button>
      </section>

      <section className="settings-section" aria-labelledby="settings-combat-summary-layout-title">
        <h3 id="settings-combat-summary-layout-title">{t('combatSummaryLayout')}</h3>
        <div className="settings-summary-blocks">
          {COMBAT_SUMMARY_BLOCKS.map(({ id, labelKey }) => (
            <label className="settings-motion-toggle" key={id}>
              <input
                type="checkbox"
                checked={summaryLayout[id]}
                onChange={(event) => {
                  const { checked } = event.currentTarget;
                  apply((current) => ({
                    ...current,
                    combat_summary_layout: {
                      ...readCombatSummaryLayout(current.combat_summary_layout),
                      [id]: checked,
                    },
                  }));
                }}
              />
              <span>{t(labelKey)}</span>
            </label>
          ))}
        </div>
      </section>

      <footer className="settings-footer">
        <span>{t('autosaveNotice')}</span>
        <button type="button" className="settings-done" onClick={onClose}>{t('done')}</button>
      </footer>
    </Modal>
  );
}
