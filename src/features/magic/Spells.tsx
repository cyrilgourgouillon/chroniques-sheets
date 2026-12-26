import {
  currentRound, derivedSpellSaveDC, spellAttackBonus, spendPart,
} from '@/features/character/model';
import { CheckDie, RollAct } from '@/features/dice';
import {
  advisedProgression, castingPart, castingTimeTag, castsSpells, castSpell, groupSpellsByLevel, knownSpells, restoreSpellSlot, slotForSpell, slotProgression, SPELL_COMPONENTS, spellSlotRows, spendSpellSlot,
  withSlotProgression, type SlotProgression, type Spell,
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
import Icon from '@/shared/ui/common/Icon';

function SpellCard({ spell }: { spell: Spell }) {
  const { data, apply } = useSheet();
  const slot = spell.level ? slotForSpell(data, spell.level) : undefined;
  const components = Object.entries(SPELL_COMPONENTS)
    .filter(([column]) => data[SPELLS.field(spell.row, column)] === 'true')
    .map(([, label]) => t(label));
  const awayField = SPELLS.field(spell.row, 'combat');
  const name = spell.title || t('untitled');
  // A cantrip has no slot to spend: rolling its dice is casting it.
  const afterRoll = spell.level === 0 && currentRound(data) !== null ? () => apply((current) => spendPart(current, castingPart(spell.time))) : undefined;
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
        ...(components.length ? [[t(components.length === 1 ? 'component' : 'components'), components.join(', ')] as const] : []),
      ]}
    >
      {(spell.rolls.length > 0 || Boolean(spell.level) || spell.concentration) && (
        <div className="acts">
          {spell.rolls.map((item, index) => <RollAct key={index} roll={item} owner={name} onReveal={afterRoll} />)}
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

const ADVICE_KEYS = { half: 'slotsAdviceHalf', third: 'slotsAdviceThird', pact: 'slotsAdvicePact' } as const;

/** The class says one thing and the slots another. One answer is enough: the question does not come back. */
function SlotAdvice() {
  const { data, apply } = useSheet();
  const advised = advisedProgression(data);
  if (!advised) return null;
  const settle = (progression: SlotProgression) => apply((sheet) => withSlotProgression(sheet, progression));
  const className = fieldText(advised === 'third' ? data.sous_classe : data.classe).trim();
  return (
    <aside className="slot-advice">
      <p>{t(ADVICE_KEYS[advised], { className })}</p>
      <button type="button" className="secondary" onClick={() => settle(advised)}>{t('slotsAdviceTake')}</button>
      <button type="button" className="quiet" onClick={() => settle(slotProgression(data))}>{t('slotsAdviceKeep')}</button>
    </aside>
  );
}

/** The spells next to the slots that cast them. Characters without magic do not see it. */
export default function Spells() {
  const { data, apply } = useSheet();
  const { edit, add } = useEditing();
  if (!castsSpells(data)) return null;
  const editSlots = () => edit({ kind: 'slots' });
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
      <SlotAdvice />
      {groups.map(({ level, slots, spells: known }) => {
        const handy = known.filter((spell) => !isAway(spell));
        const away = known.filter(isAway);
        const isPlain = (spell: Spell) => !spell.level && !spell.rolls.length && !spell.concentration;
        const active = handy.filter((spell) => !isPlain(spell));
        const plain = handy.filter(isPlain);
        return (
          <section key={String(level)} className="level" aria-label={levelTitle(level)}>
            <header>
              <h3>
                {level ? (
                  <button type="button" title={t('editSlots')} aria-label={t('editSlotsOf', { level })} onClick={editSlots}>
                    {levelTitle(level)}
                    <Icon name="settings" />
                  </button>
                ) : levelTitle(level)}
              </h3>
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
