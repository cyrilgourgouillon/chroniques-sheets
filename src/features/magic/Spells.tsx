import { derivedSpellSaveDC, spellAttackBonus } from '@/features/character/model';
import { CheckDie, RollAct } from '@/features/dice';
import {
  castsSpells, castSpell, groupSpellsByLevel, knownSpells, restoreSpellSlot, slotForSpell, spellSlotRows, spendSpellSlot, type Spell,
} from '@/features/magic/model';
import { t } from '@/shared/i18n';
import { useEditing } from '@/shared/sheet/editing';
import { fieldText } from '@/shared/sheet/fieldText';
import { concentrateOn, concentrationSpell, endConcentration } from '@/shared/sheet/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import { SPELLS } from '@/shared/sheet/sheetLists';
import Beads from '@/shared/ui/blocks/Beads';
import Block from '@/shared/ui/blocks/Block';
import { Away, Card } from '@/shared/ui/blocks/Card';
import { castingTimeTag } from './model/castingTime';

function SpellCard({ spell }: { spell: Spell }) {
  const { data, apply } = useSheet();
  const slot = spell.level ? slotForSpell(data, spell.level) : undefined;
  const awayField = SPELLS.field(spell.row, 'combat');
  const name = spell.title || t('untitled');
  const isHeld = spell.concentration && Boolean(spell.title) && concentrationSpell(data) === spell.title;
  return (
    <Card
      list="sorts"
      row={spell.row}
      title={spell.title}
      tags={[castingTimeTag(spell.time), spell.range, spell.concentration && t('concentration'), spell.ritual && t('ritual')]}
      body={spell.description}
      away={{ field: awayField, value: data[awayField] === 'false' }}
      slim={!spell.level && !spell.rolls.length && !spell.concentration}
      searchable
      facts={[
        [t('castingTime'), spell.time || t('unspecified')],
        [t('range'), spell.range || t('unspecified')],
        ...(data[SPELLS.field(spell.row, 'materiel')] === 'true' ? [[t('component'), t('material')] as const] : []),
      ]}
    >
      {(spell.rolls.length > 0 || Boolean(spell.level) || spell.concentration) && (
        <div className="acts">
          {spell.rolls.map((item, index) => <RollAct key={index} roll={item} owner={name} />)}
          {Boolean(spell.level) && (
            <button
              type="button"
              className="act act--spend"
              disabled={!slot}
              aria-label={slot ? t('spendSlotFor', { name, level: slot.spellLevel }) : t('noSlotFor', { name })}
              onClick={() => { if (slot) apply((current) => castSpell(current, spell, slot.spellLevel)); }}
            >
              <i aria-hidden="true" />
              <span>
                <b>{slot ? t('levelShort', { level: slot.spellLevel }) : t('exhausted')}</b>
                <small>{t(slot ? 'spend' : 'noSlotLeft')}</small>
              </span>
            </button>
          )}
          {spell.concentration && spell.title && (
            <button
              type="button"
              className="act-both"
              aria-pressed={isHeld}
              aria-label={t(isHeld ? 'stopConcentratingOn' : 'concentrateOnNamed', { name })}
              onClick={() => apply((current) => (isHeld ? endConcentration(current) : concentrateOn(current, spell.title)))}
            >
              {t(isHeld ? 'stopConcentrating' : 'concentrate')}
            </button>
          )}
        </div>
      )}
    </Card>
  );
}

const levelTitle = (level: number | null) => {
  if (level === 0) return t('cantripsShort');
  return level ? t('levelNumber', { level }) : t('withoutLevel');
};

/** The spells next to the slots that cast them. Characters without magic do not see it. */
export default function Spells() {
  const { data, apply } = useSheet();
  const { edit, add } = useEditing();
  if (!castsSpells(data)) return null;
  const spells = knownSpells(data);
  const groups = groupSpellsByLevel(spells, spellSlotRows(data).filter(({ total }) => total > 0));
  const isAway = ({ row }: Spell) => data[SPELLS.field(row, 'combat')] === 'false';
  const difficulty = fieldText(data.dd_sauvegarde).trim() || String(derivedSpellSaveDC(data));
  return (
    <Block
      title={t('magicBlock')}
      id="sorts"
      chapter="magie"
      addLabel={t('addSpell')}
      onAdd={() => add('sorts')}
      onOrder={spells.length > 1 ? () => edit({ kind: 'order', list: 'sorts' }) : undefined}
      aside={(
        <>
          <button type="button" className="fact-button" aria-label={t('spellSaveDcEdit', { value: difficulty })} title={t('editCasting')} onClick={() => edit({ kind: 'casting' })}>
            {t('dc')}
            <b>{difficulty}</b>
          </button>
          <span className="fact-inline">
            {t('attack')}
            <CheckDie label={t('spellAttack')} bonus={spellAttackBonus(data)} />
          </span>
        </>
      )}
    >
      {groups.map(({ level, slots, spells: known }) => {
        const handy = known.filter((spell) => !isAway(spell));
        const away = known.filter(isAway);
        const isPlain = (spell: Spell) => !spell.level && !spell.rolls.length && !spell.concentration;
        const active = handy.filter((spell) => !isPlain(spell));
        const plain = handy.filter(isPlain);
        return (
          <section key={String(level)} className="level" aria-label={levelTitle(level)}>
            <header>
              <h3>{levelTitle(level)}</h3>
              {slots && (
                <Beads
                  total={slots.total}
                  spent={slots.spent}
                  label={t('slotsOfLevel', { level: slots.spellLevel })}
                  onSpend={() => apply((current) => spendSpellSlot(current, slots.spellLevel))}
                  onRestore={() => apply((current) => restoreSpellSlot(current, slots.spellLevel))}
                />
              )}
            </header>
            {active.length > 0 && <ul className="cards">{active.map((spell) => <SpellCard key={spell.row} spell={spell} />)}</ul>}
            {plain.length > 0 && <div className="passive"><ul>{plain.map((spell) => <SpellCard key={spell.row} spell={spell} />)}</ul></div>}
            <Away label={t('putAwayList')} names={away.map(({ title }) => title || t('untitled'))}>{away.map((spell) => <SpellCard key={spell.row} spell={spell} />)}</Away>
          </section>
        );
      })}
    </Block>
  );
}
