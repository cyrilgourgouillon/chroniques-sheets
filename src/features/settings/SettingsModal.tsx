import Modal from '@/shared/ui/common/Modal';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  DICE_MOTION_SLIDER_MAX, DICE_SIZE_MAX, DICE_SIZE_MIN, diceMotionFromPosition, diceMotionToPosition,
  readDiceMotion, readDiceSize,
} from '@/features/dice/model/diceMotion';
import { COMBAT_SUMMARY_BLOCKS, readCombatSummaryLayout } from '@/shared/sheet/combatSummaryLayout';
import {
  DEFAULT_TILE_LAYOUT,
  hiddenTiles,
  orderedTiles,
  TILE_BY_ID,
  type TileGroup,
  type TileId,
  type TileLayout,
} from '@/shared/sheet/tileLayout';
import { DEFAULT_TEXTAREA_MODE } from '@/shared/sheet/model';
import { useTileLayout } from '@/shared/hooks/useTileLayout';
import { setLanguage, t, useLanguage } from '@/shared/i18n';
import { foldField, SECTIONS } from '@/shared/sheet/sections';
import { THEMES, type Theme } from './data/themes';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  openAtDice?: boolean;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
}

const TILE_GROUPS: TileGroup[] = ['top', 'left', 'right', 'bottom'];
const MOTION_SLIDER = {
  min: 0,
  max: DICE_MOTION_SLIDER_MAX,
  read: readDiceMotion,
  toPosition: diceMotionToPosition,
  fromPosition: diceMotionFromPosition,
};
const DICE_SLIDERS = [
  { field: 'dice_throw_power', label: 'diceThrowPower', ...MOTION_SLIDER },
  { field: 'dice_spin_power', label: 'diceSpinPower', ...MOTION_SLIDER },
  {
    field: 'dice_size', label: 'diceSize', min: DICE_SIZE_MIN, max: DICE_SIZE_MAX, read: readDiceSize,
  },
] as const;
const GROUP_LABELS = {
  top: 'aboveColumns',
  left: 'leftColumn',
  right: 'rightColumn',
  bottom: 'belowColumns',
} as const;

function isTheme(value: string): value is Theme {
  return THEMES.some(({ value: theme }) => theme === value);
}

function isTileGroup(value: string): value is TileGroup {
  return TILE_GROUPS.some((group) => group === value);
}

function cloneDefaultLayout(): TileLayout {
  return {
    top: [...DEFAULT_TILE_LAYOUT.top],
    left: [...DEFAULT_TILE_LAYOUT.left],
    right: [...DEFAULT_TILE_LAYOUT.right],
    bottom: [...DEFAULT_TILE_LAYOUT.bottom],
  };
}

export default function SettingsModal({
  isOpen,
  onClose,
  openAtDice = false,
  theme,
  onThemeChange,
}: SettingsModalProps) {
  const { data, update, apply } = useSheet();
  const language = useLanguage();
  const layout = useTileLayout();
  const hidden = hiddenTiles(layout);
  const visible = orderedTiles(layout);
  const foldFields = SECTIONS.filter(({ id, foldable }) => foldable !== false && visible.includes(id))
    .map(({ id }) => foldField(id));
  const foldedCount = foldFields.filter((field) => data[field] === 'true').length;
  const setSectionsFolded = (folded: boolean) => apply((current) => ({
    ...current,
    ...Object.fromEntries(foldFields.map((field) => [field, String(folded)])),
  }));
  const summaryLayout = readCombatSummaryLayout(data.combat_summary_layout);

  const saveLayout = (nextLayout: TileLayout) => update('tile_layout', nextLayout);
  const move = (group: TileGroup, id: TileId, offset: -1 | 1) => {
    if (id === 'header') return;
    const index = layout[group].indexOf(id);
    const destination = index + offset;
    if (index < 0 || destination < 0 || destination >= layout[group].length) return;
    if (group === 'top' && destination === 0 && layout.top[0] === 'header') return;
    const nextGroup = [...layout[group]];
    nextGroup.splice(index, 1);
    nextGroup.splice(destination, 0, id);
    saveLayout({ ...layout, [group]: nextGroup });
  };
  const place = (id: TileId, destination: TileGroup) => {
    if (id === 'header' || (id === 'caracteristiques' && destination !== 'top' && destination !== 'bottom')) return;
    const source = TILE_GROUPS.find((group) => layout[group].includes(id));
    if (!source || source === destination) return;
    const index = layout[source].indexOf(id);
    const nextLayout: TileLayout = {
      top: layout.top.filter((tileId) => tileId !== id),
      left: layout.left.filter((tileId) => tileId !== id),
      right: layout.right.filter((tileId) => tileId !== id),
      bottom: layout.bottom.filter((tileId) => tileId !== id),
    };
    nextLayout[destination].splice(Math.min(index, nextLayout[destination].length), 0, id);
    saveLayout(nextLayout);
  };
  const remove = (group: TileGroup, id: TileId) => {
    if (id === 'header') return;
    saveLayout({ ...layout, [group]: layout[group].filter((tileId) => tileId !== id) });
  };
  const add = (id: TileId, group: TileGroup) => {
    if (id === 'header' || (id === 'caracteristiques' && group !== 'top' && group !== 'bottom')) return;
    saveLayout({ ...layout, [group]: [...layout[group], id] });
  };
  const resetConfiguration = () => apply((current) => ({
    ...current,
    tile_layout: cloneDefaultLayout(),
  }));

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
      <section className="settings-section" aria-labelledby="settings-language-title">
        <h3 id="settings-language-title">{t('language')}</h3>
        <label className="settings-theme-picker">
          <span>{t('language')}</span>
          <select value={language} onChange={(event) => setLanguage(event.target.value === 'en' ? 'en' : 'fr')}>
            <option value="fr">{t('french')}</option>
            <option value="en">{t('english')}</option>
          </select>
        </label>
      </section>

      <section className="settings-section" aria-labelledby="settings-theme-title">
        <h3 id="settings-theme-title">{t('theme')}</h3>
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
      </section>

      <section className="settings-section" aria-labelledby="settings-textarea-title">
        <h3 id="settings-textarea-title">{t('textAreas')}</h3>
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
      </section>

      <section className="settings-section" aria-labelledby="settings-motion-title">
        <h3 id="settings-motion-title">{t('accessibility')}</h3>
        <label className="settings-motion-toggle">
          <input
            type="checkbox"
            checked={data.reduce_motion === 'true'}
            onChange={(event) => update('reduce_motion', event.target.checked ? 'true' : 'false')}
          />
          <span>{t('reduceMotion')}</span>
        </label>
        <p className="settings-motion-description">{t('reduceMotionHint')}</p>
      </section>

      <section className="settings-section" aria-labelledby="settings-dice-title">
        <h3 id="settings-dice-title" tabIndex={-1}>{t('diceRoller')}</h3>
        {DICE_SLIDERS.map((slider) => {
          const {
            field, label, min, max, read,
          } = slider;
          const value = read(data[field]);
          return (
            <div className="settings-dice-slider" key={field}>
              <label htmlFor={field}>{t(label)}</label>
              <output htmlFor={field} aria-hidden="true">{`${value}%`}</output>
              <input
                type="range"
                id={field}
                min={min}
                max={max}
                value={'toPosition' in slider ? slider.toPosition(value) : value}
                aria-valuetext={`${value}%`}
                onChange={({ currentTarget: { valueAsNumber } }) => {
                  update(field, String('fromPosition' in slider ? slider.fromPosition(valueAsNumber) : valueAsNumber));
                }}
              />
            </div>
          );
        })}
        <label className="settings-motion-toggle">
          <input
            type="checkbox"
            checked={data.manual_dice_throw === 'true'}
            onChange={(event) => update('manual_dice_throw', event.target.checked ? 'true' : 'false')}
            aria-describedby="settings-dice-manual-hint"
          />
          <span>{t('manualDiceThrow')}</span>
        </label>
        <p id="settings-dice-manual-hint" className="settings-motion-description">{t('manualDiceThrowHint')}</p>
        <label className="settings-motion-toggle">
          <input
            type="checkbox"
            checked={data.dismiss_dice_on_click !== 'false'}
            onChange={(event) => update('dismiss_dice_on_click', event.target.checked ? 'true' : 'false')}
            aria-describedby="settings-dice-dismiss-hint"
          />
          <span>{t('dismissDiceOnClick')}</span>
        </label>
        <p id="settings-dice-dismiss-hint" className="settings-motion-description">{t('dismissDiceOnClickHint')}</p>
      </section>

      <section className="settings-section" aria-labelledby="settings-compact-title">
        <h3 id="settings-compact-title">{t('compactDisplay')}</h3>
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
      </section>

      {isOpen && (
      <details className="settings-section settings-layout-disclosure">
        <summary>{t('panelLayout')}</summary>
        <div className="settings-section-heading">
          <div>
            <p>{t('panelLayoutHelp')}</p>
            <p className="settings-responsive-note">{t('smallScreenLayoutHelp')}</p>
          </div>
          <button type="button" className="sheet-button settings-reset" onClick={resetConfiguration}>{t('resetLayout')}</button>
        </div>

        <div className="settings-section-folds" role="group" aria-label={t('sectionOrganization')}>
          <button type="button" className="sheet-button" disabled={foldedCount === foldFields.length} onClick={() => setSectionsFolded(true)}>
            {t('collapseAll')}
          </button>
          <button type="button" className="sheet-button" disabled={foldedCount === 0} onClick={() => setSectionsFolded(false)}>
            {t('expandAll')}
          </button>
        </div>

        <div className="settings-layout-zones">
          {TILE_GROUPS.map((group) => (
            <section className={`settings-layout-zone settings-layout-zone-${group}`} key={group} aria-labelledby={`settings-zone-${group}`}>
              <h4 id={`settings-zone-${group}`}>{t(GROUP_LABELS[group])}</h4>
              <p className="settings-zone-hint">
                {group === 'top' || group === 'bottom'
                  ? t('fullWidthPanels')
                  : t('oneColumnPanels')}
              </p>
              <ol className="settings-tile-list" aria-label={t(GROUP_LABELS[group])}>
                {layout[group].map((id, index) => (
                  <li className={`settings-layout-block${id === 'header' ? ' settings-layout-block-fixed' : ''}`} key={id}>
                    <span className="settings-tile-name">
                      <strong>{String(index + 1).padStart(2, '0')}</strong>
                      {t(TILE_BY_ID[id].labelKey)}
                      {id === 'caracteristiques' && <small className="settings-width-label">{t('twoColumnsOnly')}</small>}
                    </span>
                    {id === 'header' ? (
                      <span className="settings-fixed-label">{t('alwaysAtTheTop')}</span>
                    ) : (
                      <span className="settings-tile-actions">
                        <button type="button" aria-label={t('movePanelUp', { panel: t(TILE_BY_ID[id].labelKey), group: t(GROUP_LABELS[group]) })} disabled={index === 0 || (group === 'top' && index === 1 && layout.top[0] === 'header')} onClick={() => move(group, id, -1)}>↑</button>
                        <button type="button" aria-label={t('movePanelDown', { panel: t(TILE_BY_ID[id].labelKey), group: t(GROUP_LABELS[group]) })} disabled={index === layout[group].length - 1} onClick={() => move(group, id, 1)}>↓</button>
                        <select
                          className="settings-placement-select"
                          aria-label={t('panelPlacement', { panel: t(TILE_BY_ID[id].labelKey) })}
                          title={t('changeWidthAndPosition')}
                          value={group}
                          onChange={(event) => {
                            if (isTileGroup(event.target.value)) place(id, event.target.value);
                          }}
                        >
                          <optgroup label={t('fullWidth')}>
                            <option value="top">{t('layoutAbove')}</option>
                            <option value="bottom">{t('layoutBelow')}</option>
                          </optgroup>
                          {id !== 'caracteristiques' && (
                          <optgroup label={t('oneColumn')}>
                            <option value="left">{t('layoutLeft')}</option>
                            <option value="right">{t('layoutRight')}</option>
                          </optgroup>
                          )}
                        </select>
                        <button type="button" className="settings-remove-tile" title={t('hidePanel', { panel: t(TILE_BY_ID[id].labelKey) })} aria-label={t('hidePanel', { panel: t(TILE_BY_ID[id].labelKey) })} onClick={() => remove(group, id)}>−</button>
                      </span>
                    )}
                  </li>
                ))}
                {!layout[group].length && <li className="settings-layout-empty">{t('noPanelsShown')}</li>}
              </ol>
            </section>
          ))}
        </div>

        <section className="settings-hidden-zone" aria-labelledby="settings-hidden-title">
          <div>
            <h4 id="settings-hidden-title">{t('hiddenPanels')}</h4>
            <p>{t('restorePanelHint')}</p>
          </div>
          {hidden.length ? (
            <ul className="settings-hidden-list">
              {hidden.map(({ id, labelKey }) => (
                <li className="settings-hidden-block" key={id}>
                  <span className="settings-tile-name">
                    {t(labelKey)}
                    {id === 'caracteristiques' && <small className="settings-width-label">{t('twoColumnsOnly')}</small>}
                  </span>
                  <span className={`settings-hidden-actions${id === 'caracteristiques' ? ' settings-hidden-actions-wide-only' : ''}`}>
                    <button type="button" className="settings-add-tile" title={t('addAboveColumns')} aria-label={t('addPanelAbove', { panel: t(labelKey) })} onClick={() => add(id, 'top')}>{`${t('columnCountShort', { count: 2 })} ↑`}</button>
                    <button type="button" className="settings-add-tile" title={t('addBelowColumns')} aria-label={t('addPanelBelow', { panel: t(labelKey) })} onClick={() => add(id, 'bottom')}>{`${t('columnCountShort', { count: 2 })} ↓`}</button>
                    {id !== 'caracteristiques' && (
                    <>
                      <button type="button" className="settings-add-tile" title={t('addLeftColumn')} aria-label={t('addPanelLeft', { panel: t(labelKey) })} onClick={() => add(id, 'left')}>{`${t('columnCountShort', { count: 1 })} ←`}</button>
                      <button type="button" className="settings-add-tile" title={t('addRightColumn')} aria-label={t('addPanelRight', { panel: t(labelKey) })} onClick={() => add(id, 'right')}>{`${t('columnCountShort', { count: 1 })} →`}</button>
                    </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="settings-layout-empty">{t('allPanelsAreShown')}</p>
          )}
        </section>
      </details>
      )}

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
