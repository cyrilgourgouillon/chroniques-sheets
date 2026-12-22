import { useSheet } from '@/shared/sheet/SheetContext';
import { ABILITIES, SKILLS, sortSkills } from '@/features/character';
import { RollButton } from '@/features/dice';
import Modal from '@/shared/ui/common/Modal';
import {
  abilityModifier,
  abilityScore,
  formatModifier,
  initiativeBonus,
  proficiencyBonus,
  savingThrowBonus,
  skillBonus,
} from '@/features/character/model';
import SkillSortSelect from '@/shared/sheet/SkillSortSelect';

import { t, type TranslationKey } from '@/shared/i18n';

const ABILITY_SHORT_KEYS: Record<string, TranslationKey> = {
  force: 'strengthShort',
  dexterite: 'dexterityShort',
  constitution: 'constitutionShort',
  intelligence: 'intelligenceShort',
  sagesse: 'wisdomShort',
  charisme: 'charismaShort',
};

export default function QuickReferencePanel({ open, onToggle }: { 'open': boolean; onToggle: () => void }) {
  const { data } = useSheet();
  const profBonus = proficiencyBonus(data);
  const initiative = initiativeBonus(data);
  const skills = sortSkills(SKILLS, data.tri_competences === 'ability' ? 'ability' : 'name');

  return (
    <div className="quick-reference-widget">
      <button
        type="button"
        className="sheet-tools-launcher quick-reference-launcher"
        data-tooltip={t('referenceTooltip')}
        aria-expanded={open}
        aria-controls="quick-reference-content"
        onClick={onToggle}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z" />
          <path d="M4 6h13M8 9h8M8 12h5M8 16h8" />
        </svg>
        <span>{t('scoresSkills')}</span>
      </button>
      <Modal
        id="quick-reference-dialog"
        isOpen={open}
        onClose={onToggle}
        presentation="popup"
        eyebrow={t('quickReference')}
        title={t('abilityScoresSkills')}
        closeLabel={t('closeAbilityScoresAndSkills')}
        className="app-modal-popup--reference"
      >
        <section className="quick-reference-panel">
          <div id="quick-reference-content" className="quick-reference-content">
            <div className="quick-reference-stats">
              <div className="quick-reference-stat">
                <span>{t('proficiencyBonus')}</span>
                <strong>{formatModifier(profBonus)}</strong>
              </div>
              <div className="quick-reference-stat">
                <span>{t('initiative')}</span>
                <strong>{formatModifier(initiative)}</strong>
                <RollButton label={t('initiative')} bonus={initiative} />
              </div>
            </div>

            <section className="quick-reference-section" aria-labelledby="quick-abilities-heading">
              <h3 id="quick-abilities-heading">{t('abilityScores')}</h3>
              <div className="quick-ability-grid">
                {ABILITIES.map((ability) => {
                  const score = abilityScore(data[ability.key]);
                  const modifier = abilityModifier(data[ability.key]);
                  const save = savingThrowBonus(data, ability.key);
                  return (
                    <article className="quick-ability-card" data-ability={ability.key} key={ability.key}>
                      <div className="quick-ability-actions">
                        <div className="quick-ability-name">{t(ability.labelKey).replace(/^\S+\s*/, '')}</div>
                      </div>
                      <div className="quick-ability-values">
                        <div className="quick-ability-score">
                          <strong>{score}</strong>
                          <span>{t('value')}</span>
                        </div>
                        <div className="quick-ability-modifier">
                          <strong>{formatModifier(modifier)}</strong>
                          <span>{t('mod')}</span>
                        </div>
                      </div>
                      <div className="quick-ability-save">
                        <span>{t('savingThrow')}</span>
                        <strong>{formatModifier(save)}</strong>
                        <RollButton label={t('savingThrowFor', { ability: t(ability.labelKey) })} bonus={save} />
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="quick-reference-section" aria-labelledby="quick-skills-heading">
              <h3 id="quick-skills-heading">{t('skills')}</h3>
              <div className="quick-skill-grid">
                {skills.map((skill) => (
                  <div className="quick-skill-row" key={skill.key}>
                    <span className="quick-skill-name">{t(skill.labelKey)}</span>
                    <span className="quick-skill-ability" data-ability={skill.ability}>{t(ABILITY_SHORT_KEYS[skill.ability])}</span>
                    <strong className="quick-skill-bonus">{formatModifier(skillBonus(data, skill))}</strong>
                    <RollButton label={t(skill.labelKey)} bonus={skillBonus(data, skill)} />
                  </div>
                ))}
              </div>
              <div className="quick-reference-skill-sort">
                <SkillSortSelect />
              </div>
            </section>
          </div>
        </section>
      </Modal>
    </div>
  );
}
