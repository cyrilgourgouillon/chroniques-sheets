import { useId, useState } from 'react';
import Modal from '@/shared/ui/common/Modal';
import { Choice, Section, Switch } from '@/shared/ui/fields/Fields';
import { DiceSetPicker } from '@/features/collection';
import { LayoutBoard, type PageColumns } from '@/features/layout';
import {
  diceSetOf, drawOtherDice, hasOneColor, hasRandomDice, TriumphButton,
} from '@/features/dice';
import { updatePreferences, usePreferences } from '@/shared/preferences';
import { setLanguage, t, useLanguage } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { keepsItsTiles, type Theme } from '@/shared/theme';
import D20ColorPicker from './D20ColorPicker';
import PercentSlider from './PercentSlider';
import SettingsNav, { tabIdOf, type SettingsPage } from './SettingsNav';
import ThemePicker from './ThemePicker';

interface SettingsProps {
  columns: PageColumns;
  theme: string;
  onThemeChange: (theme: Theme) => void;
}

interface SettingsModalProps extends SettingsProps {
  /** The page that it opens at, when it is open. */
  openAt: SettingsPage | null;
  onClose: () => void;
}

function Appearance({ theme, onThemeChange }: Pick<SettingsProps, 'theme' | 'onThemeChange'>) {
  const { darkTiles } = usePreferences();
  const hasOwnTiles = keepsItsTiles(theme);
  return (
    <>
      <Section title={t('theme')}><ThemePicker theme={theme} onChange={onThemeChange} /></Section>
      <Section>
        <Switch
          label={t('darkTiles')}
          hint={t(hasOwnTiles ? 'darkTilesOwn' : 'darkTilesHint')}
          checked={darkTiles}
          disabled={hasOwnTiles}
          onChange={(isOn) => updatePreferences({ darkTiles: isOn })}
        />
      </Section>
    </>
  );
}

function Display() {
  const { reduceMotion } = usePreferences();
  const language = useLanguage();
  return (
    <>
      <Section title={t('language')}>
        <Choice
          label={t('language')}
          value={language}
          options={[{ value: 'fr', label: t('french') }, { value: 'en', label: t('english') }]}
          onPick={(value) => setLanguage(value === 'en' ? 'en' : 'fr')}
        />
      </Section>
      <Section>
        <Switch label={t('reduceMotion')} hint={t('reduceMotionHint')} checked={reduceMotion} onChange={(isOn) => updatePreferences({ reduceMotion: isOn })} />
      </Section>
    </>
  );
}

/** What shows on the photographs comes first: with every set found, they fill more than a page. */
function Dice() {
  const { data } = useSheet();
  return (
    <>
      <Section title={t(!hasRandomDice(data) && hasOneColor(diceSetOf(data)) ? 'diceColor' : 'd20Color')}>
        <D20ColorPicker />
        <TriumphButton set={hasRandomDice(data) ? drawOtherDice : diceSetOf(data)} />
      </Section>
      <Section><DiceSetPicker /></Section>
    </>
  );
}

function Throws() {
  const { criticalEffects, manualDiceThrow, dismissDiceOnClick } = usePreferences();
  return (
    <>
      <Section>
        <PercentSlider preference="diceSize" />
        <Switch label={t('manualDiceThrow')} hint={t('manualDiceThrowHint')} checked={manualDiceThrow} onChange={(isOn) => updatePreferences({ manualDiceThrow: isOn })} />
        {!manualDiceThrow && (
          <>
            <PercentSlider preference="diceThrowPower" />
            <PercentSlider preference="diceSpinPower" />
          </>
        )}
      </Section>
      <Section>
        <Switch label={t('criticalEffects')} hint={t('criticalEffectsHint')} checked={criticalEffects} onChange={(isOn) => updatePreferences({ criticalEffects: isOn })} />
        <Switch label={t('dismissDiceOnClick')} hint={t('dismissDiceOnClickHint')} checked={dismissDiceOnClick} onChange={(isOn) => updatePreferences({ dismissDiceOnClick: isOn })} />
      </Section>
    </>
  );
}

/** One page at a time, chosen from the summary. */
function Settings({ firstPage, ...props }: SettingsProps & { firstPage: SettingsPage }) {
  const [page, setPage] = useState(firstPage);
  const panelId = useId();
  return (
    <div className="settings">
      <SettingsNav page={page} panelId={panelId} onPick={setPage} />
      {/* Each page starts from its top. */}
      <div key={page} className="settings-page" id={panelId} role="tabpanel" aria-labelledby={tabIdOf(page)}>
        {page === 'appearance' && <Appearance {...props} />}
        {page === 'display' && <Display />}
        {page === 'dice' && <Dice />}
        {page === 'throws' && <Throws />}
        {page === 'layout' && <LayoutBoard columns={props.columns} />}
      </div>
    </div>
  );
}

export default function SettingsModal({ openAt, onClose, ...props }: SettingsModalProps) {
  return (
    <Modal
      isOpen={openAt !== null}
      onClose={onClose}
      title={t('sheetSettings')}
      closeLabel={t('closeSettings')}
      className="app-modal--settings"
      initialFocus={openAt ? `#${tabIdOf(openAt)}` : undefined}
    >
      {openAt && <Settings key={openAt} firstPage={openAt} {...props} />}
      <footer className="app-modal-foot">
        <p className="hint">{t('autosaveNotice')}</p>
        <button type="button" className="primary" onClick={onClose}>{t('done')}</button>
      </footer>
    </Modal>
  );
}
