import ClassFeatureCounter from '@/features/campaign/ClassFeatureCounter';
import { formatModifier } from '@/features/character/model';
import {
  combatFeatures, combatItems, combatWeapons, weaponRolls, type CombatEntry,
} from '@/features/combat/model';
import { useDice, useNextRoll } from '@/features/dice';
import { StockCounter } from '@/features/inventory';
import { usePageKeys } from '@/shared/hooks/usePageKeys';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { WeaponAttackAndDamageButton, WeaponDamageRollButton, WeaponRollButton } from '../WeaponRollButtons';
import SummaryEntry from './SummaryEntry';
import SummarySection from './SummarySection';

type EntriesProps = { onDetails: (entry: CombatEntry) => void };

export function SummaryAttacks({ onDetails }: EntriesProps) {
  const { data } = useSheet();
  const weapons = combatWeapons(data);
  const { roll } = useDice();
  const next = useNextRoll();
  usePageKeys(({ code, shiftKey }) => {
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code);
    const weapon = digit && weapons[Number(digit[1]) - 1];
    if (!weapon) return;
    const { attack, attackAndDamage } = weaponRolls(data, weapon.row);
    const mode = next?.mode ?? 'normal';
    roll((shiftKey && attackAndDamage(mode)) || attack(mode));
    next?.setMode('normal');
  });
  return (
    <SummarySection title={t('attacks')} className="summary-attacks" anchor="summary-attacks" emptyMessage={weapons.length ? undefined : t('emptyCombatWeapons')}>
      <ul className="summary-entry-list">
        {weapons.map((weapon, index) => (
          <SummaryEntry
            key={weapon.row}
            entry={weapon}
            shortcut={index < 9 ? String(index + 1) : undefined}
            meta={weapon.damageType}
            onDetails={onDetails}
            actions={(
              <>
                <WeaponRollButton row={weapon.row} className="roll-chip">
                  <span>{t('attack')}</span>
                  <b>{formatModifier(weapon.attackBonus)}</b>
                </WeaponRollButton>
                <WeaponDamageRollButton row={weapon.row} className="roll-chip roll-chip--damage">
                  <span>{t('damage')}</span>
                  <b>{weapon.damage ?? '—'}</b>
                </WeaponDamageRollButton>
                <WeaponAttackAndDamageButton row={weapon.row} className="roll-chip roll-chip--both">
                  <span>{t('attackAndDamageShort')}</span>
                </WeaponAttackAndDamageButton>
              </>
            )}
          />
        ))}
      </ul>
    </SummarySection>
  );
}

export function SummaryFeatures({ onDetails }: EntriesProps) {
  const { data } = useSheet();
  const features = combatFeatures(data);
  return (
    <SummarySection title={t('classFeaturesHeading')} className="summary-features" anchor="summary-features" emptyMessage={features.length ? undefined : t('emptyCombatFeatures')}>
      <ul className="summary-entry-list">
        {features.map((feature) => (
          <SummaryEntry
            key={feature.row}
            entry={feature}
            onDetails={onDetails}
            meta={feature.innate ? t('innate') : feature.recovery
              .map(({ labelKey, amount }) => (amount === null ? t(labelKey) : `${t(labelKey)} +${amount}`))
              .join(' · ')}
            controls={!feature.innate && <ClassFeatureCounter row={feature.row} title={feature.name} compact />}
          />
        ))}
      </ul>
    </SummarySection>
  );
}

/** Nothing to show until an item is checked in the inventory: an empty card would only take room. */
export function SummaryItems({ onDetails }: EntriesProps) {
  const { data } = useSheet();
  const items = combatItems(data);
  if (!items.length) return null;
  return (
    <SummarySection title={t('combatItems')} className="summary-items">
      <ul className="summary-entry-list">
        {items.map((item) => (
          <SummaryEntry key={item.row} entry={item} onDetails={onDetails} controls={<StockCounter row={item.row} />} />
        ))}
      </ul>
    </SummarySection>
  );
}
