import {
  lazy, Suspense, useState, type ReactNode,
} from 'react';
import { ABILITIES, SKILLS, sortSkills } from '@/features/character';
import {
  CLASS_FEATURES, SPELLS, WEAPONS,
} from '@/shared/sheet/sheetLists';
import { range } from '@/shared/utils/range';
import { listRowCount } from '@/shared/sheet/model';
import { CLASS_FEATURE_RESTS, classFeatureRecovery } from '@/shared/sheet/model/classFeatureUsage';
import ClassFeatureCounter from '@/features/campaign/ClassFeatureCounter';
import {
  spellSlotField, spellSlotRows, isCantrip,
} from '@/features/magic/model';
import { SpellSlotSpend } from '@/features/magic';
import { AideddSearchButton } from '@/features/search';
import {
  readDiceExpression, readRollExpressions, RollButton, RollExpressionChoices, RollExpressionName,
  WeaponRollButton, WeaponDamageRollButton, type RollExpression,
} from '@/features/dice';
import {
  derivedInitiative,
  derivedPassivePerception,
  derivedSpellAttackBonus,
  derivedSpellSaveDC,
  formatModifier,
  proficiencyBonus,
  savingThrowBonus,
  skillBonus,
  spellcastingAbility,
  spellcastingModifier,
} from '@/features/character/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import { readCombatSummaryLayout } from '@/shared/sheet/combatSummaryLayout';
import { COIN_TYPES } from '@/shared/sheet/currency';
import Modal from '@/shared/ui/common/Modal';
import Checkbox from '@/shared/ui/fields/Checkbox';
import { PixelAvatar } from '@/features/appearance';
import {
  weaponAttackBonus, weaponDamageBonus, weaponDetails,
} from '@/features/combat/model';
import HpQuickAdjustments from '@/shared/sheet/HpQuickAdjustments';

import { t, useLanguage } from '@/shared/i18n';

const MarkdownPreview = lazy(() => import('@/shared/ui/fields/MarkdownPreview'));

/** Field text, trimmed. Imported sheets may hold numbers (kept) or objects (ignored). */
const text = (value: unknown) => {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
};
/** `'💪 Force'` → `'Force'`. */
const withoutIcon = (label: string) => label.replace(/^\S+\s*/, '');
const valueOr = (value, fallback = '—') => text(value) || fallback;
const displayModifier = (value, fallback) => {
  const raw = text(value);
  if (!raw) return fallback === null ? '—' : formatModifier(fallback);
  const numeric = Number(raw);
  return Number.isFinite(numeric) ? formatModifier(numeric) : raw;
};
const included = (data, includeField, contentField) => {
  if (data[includeField] !== undefined) return data[includeField] === 'true';
  return Boolean(text(data[contentField]));
};
const flagged = (data, field) => data[field] === 'true';

// Keep the original indentation, which can be significant in Markdown.
const markdownText = (value: unknown) => (typeof value === 'string' && value.trim() ? value : text(value));

type CombatDetails = {
  title: string; description: string; nameField: string; rolls: RollExpression[];
};

function SummaryDescription({
  title, description, nameField, rolls, onDetails,
}: CombatDetails & { onDetails: (details: CombatDetails) => void }) {
  if (!description && !rolls.length) return null;

  return (
    <div className="summary-description-row">
      <div className="summary-markdown summary-description-preview" inert>
        {description && (
          <Suspense fallback={null}>
            <MarkdownPreview value={description} />
          </Suspense>
        )}
      </div>
      <button
        type="button"
        className="sheet-button summary-description-button"
        aria-haspopup="dialog"
        aria-label={t('combatDetailsFor', { name: title })}
        onClick={() => onDetails({
          title, description, nameField, rolls,
        })}
      >
        {t('combatDetails')}
      </button>
    </div>
  );
}

type SummarySectionProps = {
  title: string;
  className?: string;
  children: ReactNode;
  visible?: boolean;
  /** Shown when there is no content; without one, an empty card is not rendered at all. */
  emptyMessage?: string;
  hasContent?: boolean;
};

function SummarySection({
  title, className = '', children, visible = true, emptyMessage, hasContent = true,
}: SummarySectionProps) {
  if (!visible || (!hasContent && !emptyMessage)) return null;
  return (
    <section className={`summary-card ${className}`}>
      <h3>{title}</h3>
      {hasContent ? children : <p className="summary-empty">{emptyMessage}</p>}
    </section>
  );
}

function DeathMarks({ name, label, tone }) {
  return (
    <div className={`summary-death-group ${tone}`}>
      <span>{label}</span>
      <div role="group" aria-label={label}>
        {range(3).map((index) => (
          <Checkbox key={index} name={`${name}_${index + 1}`} aria-label={t('numberedSave', { label, number: index + 1 })} />
        ))}
      </div>
    </div>
  );
}

export default function CombatSummary() {
  const { data } = useSheet();
  const [details, setDetails] = useState<CombatDetails | null>(null);
  const closeDetails = () => setDetails(null);
  const combatRolls = (field: string) => readRollExpressions(data, field)
    .filter(({ expression }) => 'expression' in readDiceExpression(expression));
  const visible = readCombatSummaryLayout(data.combat_summary_layout);
  const language = useLanguage();
  const savesByName = [...ABILITIES].sort((left, right) => (
    withoutIcon(t(left.labelKey)).localeCompare(withoutIcon(t(right.labelKey)), language, { sensitivity: 'base' })
  ));
  const weapons = range(listRowCount(data, WEAPONS))
    .map((row) => {
      const weapon = weaponDetails(data, row);
      return {
        ...weapon,
        row,
        attackBonus: weaponAttackBonus(data, row),
        damageBonus: weaponDamageBonus(data, row),
        damage: [weapon.damageDice, weapon.damageType].filter(Boolean).join(' '),
        description: markdownText(data[WEAPONS.field(row, 'notes')]),
        rolls: combatRolls(WEAPONS.field(row, 'jets')),
        included: included(data, WEAPONS.field(row, 'combat'), WEAPONS.field(row, 'nom')),
      };
    })
    .filter((weapon) => text(weapon.name) && weapon.included);

  const features = range(listRowCount(data, CLASS_FEATURES))
    .map((row) => ({
      row,
      title: data[CLASS_FEATURES.field(row)],
      description: markdownText(data[CLASS_FEATURES.field(row, 'description')]),
      rolls: combatRolls(CLASS_FEATURES.field(row, 'jets')),
      innate: flagged(data, CLASS_FEATURES.field(row, 'innee')),
      recovery: CLASS_FEATURE_RESTS.flatMap(({ rest, labelKey }) => {
        const rule = classFeatureRecovery(data, row, rest);
        if (rule.mode === 'none') return [];
        const amount = rule.mode === 'partial' ? `+${rule.amount}` : t('featureRecoverAll');
        return [t('featureRestRecovery', { rest: t(labelKey), amount })];
      }).join(' · '),
      included: included(data, CLASS_FEATURES.field(row, 'combat'), CLASS_FEATURES.field(row)),
    }))
    .filter((feature) => text(feature.title) && feature.included);

  const spells = range(listRowCount(data, SPELLS))
    .map((row) => ({
      row,
      level: data[SPELLS.field(row, 'niveau')],
      cantrip: isCantrip(data, row),
      name: data[SPELLS.field(row, 'nom')],
      time: data[SPELLS.field(row, 'temps')],
      range: data[SPELLS.field(row, 'portee')],
      description: markdownText(data[SPELLS.field(row, 'notes')]),
      rolls: combatRolls(SPELLS.field(row, 'jets')),
      concentration: flagged(data, SPELLS.field(row, 'concentration')),
      ritual: flagged(data, SPELLS.field(row, 'rituel')),
      included: included(data, SPELLS.field(row, 'combat'), SPELLS.field(row, 'nom')),
    }))
    .filter((spell) => text(spell.name) && spell.included);

  const hasRecordedSpells = range(listRowCount(data, SPELLS))
    .some((row) => Boolean(text(data[SPELLS.field(row, 'nom')])));
  const slots = spellSlotRows(data).filter((slot) => slot.total > 0);
  const hasSpellcasting = hasRecordedSpells
    || ['caracteristique_incantation', 'modificateur_incantation', 'dd_sauvegarde', 'bonus_attaque_sort']
      .some((field) => Boolean(text(data[field])))
    || Object.entries(data).some(([field, value]) => /^emplacement_sort_\d+_\d+$/.test(field) && value === 'true')
    || Object.entries(data).some(([field, value]) => /^emplacements_sorts_niveau_\d+$/.test(field) && Boolean(text(value)));
  const spellAbility = ABILITIES.find((ability) => ability.key === spellcastingAbility(data));
  const identity = [
    t('levelNumber', { level: valueOr(data.niveau, '1') }),
    text(data.espece),
    [text(data.classe), text(data.sous_classe)].filter(Boolean).join(' / '),
  ].filter(Boolean).join(' · ');
  const hitPoints = `${valueOr(data.points_vie_actuel)} / ${valueOr(data.points_vie_max)}`;
  const appearance = typeof data.apparence === 'string' && data.apparence.trim() ? data.apparence : '—';

  return (
    <article className="combat-summary">
      <header className="summary-identity">
        <p>{t('combatSummaryTitle')}</p>
        <div className="summary-title-line">
          <PixelAvatar data={data} />
          <h2>{valueOr(data.nom_personnage, t('unnamed'))}</h2>
        </div>
        <div>{identity}</div>
      </header>

      {visible.statistics && (
      <div className="summary-stat-strip">
        <div className="summary-stat summary-hit-points">
          <span>{t('hitPointsLabel')}</span>
          <strong>{hitPoints}</strong>
          {text(data.points_vie_temp) && (
          <small>
            {t('temporaryHitPointsSummary', { amount: text(data.points_vie_temp) })}
          </small>
          )}
          <HpQuickAdjustments />
        </div>
        <div className="summary-stat">
          <span>{t('ac')}</span>
          <strong>{valueOr(data.classe_armure)}</strong>
          {flagged(data, 'bouclier') && <small>{t('activeShield')}</small>}
        </div>
        <div className="summary-stat">
          <span>{t('initiative')}</span>
          <strong>{displayModifier(data.initiative, derivedInitiative(data))}</strong>
        </div>
        <div className="summary-stat">
          <span>{t('speed')}</span>
          <strong>{valueOr(data.vitesse)}</strong>
        </div>
        <div className="summary-stat">
          <span>{t('proficiencyLabel')}</span>
          <strong>{formatModifier(proficiencyBonus(data))}</strong>
        </div>
        <div className="summary-stat">
          <span>{t('passivePerception')}</span>
          <strong>{valueOr(data.perception_passive, String(derivedPassivePerception(data)))}</strong>
        </div>
        <div className="summary-stat">
          <span>{t('inspiration')}</span>
          <strong>{t(flagged(data, 'inspiration') ? 'yes' : 'no')}</strong>
        </div>
      </div>
      )}

      {visible.appearance && (
        <div className="summary-extra-blocks">
          <SummarySection title={t('appearance')} className="summary-appearance-block">
            <p className="summary-appearance-text">{appearance}</p>
          </SummarySection>
        </div>
      )}

      <div className="summary-columns">
        <div className="summary-column">
          <SummarySection title={t('savingThrows')} className="summary-saves" visible={visible.savingThrows}>
            <div className="summary-abilities">
              {savesByName.map((ability) => (
                <RollButton
                  key={ability.key}
                  label={t('savingThrowFor', { ability: withoutIcon(t(ability.labelKey)) })}
                  bonus={savingThrowBonus(data, ability.key)}
                >
                  <span>{withoutIcon(t(ability.labelKey))}</span>
                  <strong>{formatModifier(savingThrowBonus(data, ability.key))}</strong>
                </RollButton>
              ))}
            </div>
            <div className="summary-death-saves">
              <DeathMarks name="mort_succes" label={t('successes')} tone="success" />
              <DeathMarks name="mort_echecs" label={t('failures')} tone="failure" />
            </div>
          </SummarySection>

          <SummarySection title={t('skills')} className="summary-skill-card" visible={visible.skills}>
            <div className="summary-skills">
              {sortSkills(SKILLS).map((skill) => (
                <RollButton key={skill.key} label={t(skill.labelKey)} bonus={skillBonus(data, skill)}>
                  <span>{t(skill.labelKey)}</span>
                  <strong>{formatModifier(skillBonus(data, skill))}</strong>
                </RollButton>
              ))}
            </div>
          </SummarySection>

          <SummarySection
            title={t('attacks')}
            className="summary-attacks"
            visible={visible.attacks}
            emptyMessage={t('emptyCombatWeapons')}
            hasContent={weapons.length > 0}
          >
            <ul className="summary-entry-list">
              {weapons.map((weapon) => (
                <li key={weapon.row}>
                  <div className="summary-entry-top">
                    <RollExpressionName name={text(weapon.name)} expressions={weapon.rolls} />
                    <span className="summary-attack-actions">
                      <WeaponRollButton row={weapon.row} bonus={weapon.attackBonus}>
                        <span>{t('attack')}</span>
                        <b>{formatModifier(weapon.attackBonus)}</b>
                      </WeaponRollButton>
                      <WeaponDamageRollButton row={weapon.row}>
                        <span>{t('damage')}</span>
                        <b>{formatModifier(weapon.damageBonus)}</b>
                      </WeaponDamageRollButton>
                    </span>
                  </div>
                  <div className="summary-entry-detail">
                    {text(weapon.damage) || t('damageNotEntered')}
                  </div>
                  <SummaryDescription
                    title={text(weapon.name)}
                    description={weapon.description}
                    nameField={WEAPONS.field(weapon.row, 'nom')}
                    rolls={weapon.rolls}
                    onDetails={setDetails}
                  />
                </li>
              ))}
            </ul>
          </SummarySection>

          {visible.coins && (
            <SummarySection title={t('coins')} className="summary-coin-card">
              <dl className="summary-coin-balances">
                {COIN_TYPES.map((coin) => (
                  <div key={coin}>
                    <dt>{t(coin)}</dt>
                    <dd>{valueOr(data[coin], '0')}</dd>
                  </div>
                ))}
              </dl>
            </SummarySection>
          )}
        </div>

        <div className="summary-column">
          <SummarySection
            title={t('classFeaturesHeading')}
            className="summary-features"
            visible={visible.classFeatures}
            emptyMessage={t('emptyCombatFeatures')}
            hasContent={features.length > 0}
          >
            <ul className="summary-entry-list">
              {features.map((feature) => (
                <li key={feature.row}>
                  <div className="summary-entry-top">
                    <RollExpressionName name={text(feature.title)} expressions={feature.rolls} />
                    {feature.innate && (
                      <span className="summary-feature-innate">{t('innate')}</span>
                    )}
                  </div>
                  <SummaryDescription
                    title={text(feature.title)}
                    description={feature.description}
                    nameField={CLASS_FEATURES.field(feature.row)}
                    rolls={feature.rolls}
                    onDetails={setDetails}
                  />
                  {!feature.innate && (
                    <div className="summary-feature-usage">
                      {feature.recovery && <small>{feature.recovery}</small>}
                      <ClassFeatureCounter row={feature.row} title={text(feature.title)} compact />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </SummarySection>
        </div>

        <div className="summary-column">
          {visible.spellcasting && hasSpellcasting && (
            <SummarySection title={t('spellcasting')} className="summary-spell-meta">
              <div className="summary-spell-stats">
                <div>
                  <span>{t('ability')}</span>
                  <strong>{spellAbility ? withoutIcon(t(spellAbility.labelKey)) : '—'}</strong>
                </div>
                <div>
                  <span>{t('modifier')}</span>
                  <strong>{formatModifier(spellcastingModifier(data))}</strong>
                </div>
                <div>
                  <span>{t('dc')}</span>
                  <strong>{valueOr(data.dd_sauvegarde, String(derivedSpellSaveDC(data)))}</strong>
                </div>
                <div>
                  <span>{t('attack')}</span>
                  <strong>{displayModifier(data.bonus_attaque_sort, derivedSpellAttackBonus(data))}</strong>
                </div>
              </div>
            </SummarySection>
          )}

          {/* shown whenever the sheet has a slot, whatever the class: the slot table is the source of truth */}
          {visible.spellSlots && slots.length > 0 && (
            <SummarySection title={t('spellSlots')} className="summary-slot-card">
              <div className="summary-slots">
                {slots.map((slot) => (
                  <div
                    key={slot.spellLevel}
                    className="summary-slot-level"
                  >
                    <span>
                      {t('levelLabel')}
                      {' '}
                      {slot.spellLevel}
                    </span>
                    <div className="summary-slot-boxes">
                      {range(slot.total).map((slotIndex) => (
                        <Checkbox
                          key={slotIndex}
                          name={spellSlotField(slot.spellLevel, slotIndex)}
                          aria-label={t('numberedSpellSlot', { level: slot.spellLevel, slot: slotIndex + 1 })}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </SummarySection>
          )}

          <SummarySection
            title={t('combatSpells')}
            className="summary-spells"
            visible={visible.spells}
            emptyMessage={t('emptyCombatSpells')}
            hasContent={spells.length > 0}
          >
            <ul className="summary-entry-list">
              {spells.map((spell) => (
                <li key={spell.row}>
                  <div className="summary-entry-top">
                    <RollExpressionName name={text(spell.name)} expressions={spell.rolls} />
                    <span>{spell.cantrip ? t('searchCantrip') : t('spellLevelShort', { level: valueOr(spell.level) })}</span>
                  </div>
                  <div className="summary-entry-detail">
                    {[text(spell.time), text(spell.range), spell.concentration && t('concentration'), spell.ritual && t('ritual')]
                      .filter(Boolean)
                      .join(' · ') || (!spell.description && t('detailsNotEntered'))}
                  </div>
                  <SummaryDescription
                    title={text(spell.name)}
                    description={spell.description}
                    nameField={SPELLS.field(spell.row, 'nom')}
                    rolls={spell.rolls}
                    onDetails={setDetails}
                  />
                  <SpellSlotSpend row={spell.row} slots={slots} />
                </li>
              ))}
            </ul>
          </SummarySection>
        </div>
      </div>
      <Modal
        isOpen={details !== null}
        onClose={closeDetails}
        title={details?.title ?? ''}
        className="app-modal--combat-details"
        headerActions={details && <AideddSearchButton fieldName={details.nameField} />}
        initialFocus=".app-modal-close"
      >
        {details && (
          <>
            {details.description && (
              <div className="summary-markdown summary-description-full">
                <Suspense fallback={null}>
                  <MarkdownPreview value={details.description} />
                </Suspense>
              </div>
            )}
            <RollExpressionChoices name={details.title} expressions={details.rolls} onRoll={closeDetails} />
          </>
        )}
      </Modal>
    </article>
  );
}
