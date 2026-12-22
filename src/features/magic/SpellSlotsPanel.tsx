import { fieldText } from '@/shared/sheet/fieldText';
import Checkbox from '@/shared/ui/fields/Checkbox';
import Panel from '@/shared/ui/common/SheetPanel';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  PACT_MAGIC_FIELD, spellSlotField, spellSlotOverrideField, spellSlotRows, usesPactMagic,
} from '@/features/magic/model';
import { range } from '@/shared/utils/range';

import { t } from '@/shared/i18n';

export default function SpellSlotsPanel() {
  const { data, update } = useSheet();
  const pactMagic = usesPactMagic(data);
  return (
    <Panel id="emplacements_sorts" title={t('spellSlots')}>
      <label className="spell-slots-pact">
        <Checkbox name={PACT_MAGIC_FIELD} />
        {t('usePactMagic')}
      </label>
      <p className="spell-slots-help">
        {t(pactMagic ? 'pactSlotsHelp' : 'fullCasterSlotsHelp')}
        {' '}
        {t('slotCountHelp')}
        {' '}
        {t('spellSlotHint')}
      </p>
      <div className="spell-slots">
        {spellSlotRows(data).map(({
          spellLevel, total, defaultTotal, spent,
        }) => (
          <div className="slot-row" data-empty={total === 0 || undefined} key={spellLevel}>
            <div className="slot-label">
              <label htmlFor={spellSlotOverrideField(spellLevel)}>
                {t('levelNumber', { level: spellLevel })}
              </label>
              <span>
                {t('spent')}
                {' '}
                {spent}
                /
                {total}
              </span>
            </div>
            <div className="slot-override">
              <label htmlFor={spellSlotOverrideField(spellLevel)}>{t('slots')}</label>
              <input
                id={spellSlotOverrideField(spellLevel)}
                type="number"
                min="0"
                max="20"
                step="1"
                inputMode="numeric"
                placeholder={String(defaultTotal)}
                value={fieldText(data[spellSlotOverrideField(spellLevel)])}
                onChange={(event) => update(spellSlotOverrideField(spellLevel), event.target.value)}
                aria-label={t('spellSlotCount', { level: spellLevel })}
              />
              {data[spellSlotOverrideField(spellLevel)] !== undefined && data[spellSlotOverrideField(spellLevel)] !== '' && (
              <button type="button" onClick={() => update(spellSlotOverrideField(spellLevel), '')}>{t('default')}</button>
              )}
            </div>
            <div className="slot-boxes">
              {total ? (
                range(total).map((slotIndex) => (
                  <Checkbox
                    key={slotIndex}
                    name={spellSlotField(spellLevel, slotIndex)}
                    aria-label={t('spellSlotLevel', { level: spellLevel })}
                  />
                ))
              ) : (
                <span className="slot-none">{t('emptyOption')}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
