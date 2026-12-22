import {
  derivedSpellAttackBonus, derivedSpellSaveDC, formatModifier, spellAttackBonus, spellcastingAbility, spellcastingModifier,
} from '@/features/character/model';
import {
  combatSpells, groupSpellsByLevel, type CombatEntry, type CombatSpell, type SpellSlots,
} from '@/features/combat/model';
import { RollButton } from '@/features/dice';
import { SpellSlotSpend } from '@/features/magic';
import { spellSlotField, spellSlotRows } from '@/features/magic/model';
import { t } from '@/shared/i18n';
import { ABILITIES } from '@/shared/sheet/abilities';
import { useSheet } from '@/shared/sheet/SheetContext';
import Checkbox from '@/shared/ui/fields/Checkbox';
import { range } from '@/shared/utils/range';
import SummaryEntry from './SummaryEntry';
import SummarySection from './SummarySection';
import { modifierOr, textOr } from './summaryText';

function Spellcasting() {
  const { data } = useSheet();
  const ability = ABILITIES.find(({ key }) => key === spellcastingAbility(data));
  return (
    <div className="summary-spellcasting">
      <span>
        {ability ? t(ability.labelKey) : '—'}
        {' '}
        <b>{formatModifier(spellcastingModifier(data))}</b>
      </span>
      <span>
        {t('dc')}
        {' '}
        <b>{textOr(data.dd_sauvegarde, String(derivedSpellSaveDC(data)))}</b>
      </span>
      <RollButton label={t('spellAttack')} bonus={spellAttackBonus(data)} className="roll-chip">
        <span>{t('attack')}</span>
        <b>{modifierOr(data.bonus_attaque_sort, derivedSpellAttackBonus(data))}</b>
      </RollButton>
    </div>
  );
}

function SlotBoxes({ slots: { spellLevel, total, spent } }: { slots: SpellSlots }) {
  return (
    <div className="summary-slots">
      {range(total).map((index) => (
        <Checkbox
          key={index}
          name={spellSlotField(spellLevel, index)}
          aria-label={t('numberedSpellSlot', { level: spellLevel, slot: index + 1 })}
        />
      ))}
      <small>{t('featureUsageCount', { remaining: total - spent, maximum: total })}</small>
    </div>
  );
}

const levelTitle = (level: number | null) => {
  if (level === null) return t('otherSpells');
  return level === 0 ? t('cantripsShort') : t('levelNumber', { level });
};

const spellMeta = ({
  time, range: reach, concentration, ritual,
}: CombatSpell) => [time, reach, concentration && t('concentration'), ritual && t('ritual')].filter(Boolean).join(' · ');

/** The magic of the character: spellcasting, then the slots of each level with the spells they cast. */
export default function SummaryMagic({ visible, onDetails }: {
  visible: { spellcasting: boolean; spellSlots: boolean; spells: boolean };
  onDetails: (entry: CombatEntry) => void;
}) {
  const { data } = useSheet();
  const slots = spellSlotRows(data).filter(({ total }) => total > 0);
  const spells = visible.spells ? combatSpells(data) : [];
  const [firstLevel, ...otherLevels] = groupSpellsByLevel(spells, visible.spellSlots ? slots : []);
  let titleKey: 'combatSpells' | 'spellSlots' | 'spellcasting' = 'combatSpells';
  if (!visible.spells) titleKey = visible.spellSlots ? 'spellSlots' : 'spellcasting';

  const renderSpells = (list: CombatSpell[]) => list.length > 0 && (
    <ul className="summary-entry-list">
      {list.map((spell) => (
        <SummaryEntry
          key={spell.row}
          entry={spell}
          meta={spellMeta(spell)}
          onDetails={onDetails}
          controls={spell.level !== 0 && <SpellSlotSpend row={spell.row} slots={slots} compact />}
        />
      ))}
    </ul>
  );

  return (
    <>
      <SummarySection title={t(titleKey)} className="summary-spells" anchor="summary-spells" aside={visible.spellcasting && <Spellcasting />}>
        {firstLevel && (
          <>
            <div className="summary-spell-level">
              <h4>{levelTitle(firstLevel.level)}</h4>
              {firstLevel.slots && <SlotBoxes slots={firstLevel.slots} />}
            </div>
            {renderSpells(firstLevel.spells)}
          </>
        )}
        {visible.spells && spells.length === 0 && <p className="summary-empty">{t('emptyCombatSpells')}</p>}
      </SummarySection>
      {/* A card for each level, so that they spread over the columns of the page. */}
      {otherLevels.map((group) => (
        <SummarySection key={group.level} title={levelTitle(group.level)} className="summary-spells" aside={group.slots && <SlotBoxes slots={group.slots} />}>
          {renderSpells(group.spells)}
        </SummarySection>
      ))}
    </>
  );
}
