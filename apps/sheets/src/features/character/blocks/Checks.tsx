import { useEffect, useRef } from 'react';
import {
  abilityModifier, abilityScore, isFlagged, savingThrowBonus, skillBonus, skillMultiplier,
} from '@/features/character/model';
import { CheckDie } from '@/features/dice';
import { t, useLanguage } from '@/shared/i18n';
import { ABILITIES, SKILLS, sortSkills } from '@/shared/sheet/abilities';
import { useEditing } from '@/shared/sheet/editing';
import { sectionAnchor } from '@/shared/sheet/sections';
import { useSheet } from '@/shared/sheet/SheetContext';
import { range } from '@/shared/utils/range';

/** Six tiles: the modifier in large, the score and the saving throw beside it. */
export function Abilities() {
  const { data } = useSheet();
  const { edit } = useEditing();
  return (
    <section className="abilities" id={sectionAnchor('caracteristiques')} data-chapter="tests" aria-label={t('abilityScores')} tabIndex={-1}>
      {ABILITIES.map(({ key, labelKey }) => {
        const label = t(labelKey);
        const proficient = isFlagged(data, `save_${key}`);
        return (
          <section key={key} className="ability" data-ability={key} aria-label={label}>
            <button type="button" className="ability-name reach" data-field={key} title={t('editNamed', { name: label })} onClick={() => edit({ kind: 'ability', ability: key })}>
              <strong>{label}</strong>
              <span>{abilityScore(data[key])}</span>
            </button>
            <CheckDie size="l" label={t('abilityCheckFor', { ability: label })} bonus={abilityModifier(data[key])} />
            <div className="save" data-proficient={proficient || undefined}>
              <span>{t(proficient ? 'proficientSave' : 'savingThrow')}</span>
              <CheckDie quiet={!proficient} label={t('savingThrowFor', { ability: label })} bonus={savingThrowBonus(data, key)} />
            </div>
          </section>
        );
      })}
    </section>
  );
}

/** Space kept under the top bar and above the dice. */
const BAR_HEIGHT = 72;
const DOCK_HEIGHT = 66;

/** One dot for a proficiency, two for an expertise, always at the same place. */
function Mastery({ level }: { level: number }) {
  if (!level) return <span />;
  return (
    <span className="mastery" role="img" aria-label={t(level === 2 ? 'expertise' : 'proficiencyLabel')}>
      {range(level).map((dot) => <i key={dot} />)}
    </span>
  );
}

export function Skills() {
  useLanguage();
  const { data, update } = useSheet();
  const { edit } = useEditing();
  const column = useRef<HTMLElement>(null);
  const order = data.tri_competences === 'ability' ? 'ability' : 'name';

  // Taller than the screen, the list stops once its end is in sight instead of hiding it.
  useEffect(() => {
    const element = column.current;
    if (!element) return undefined;
    const place = () => element.style.setProperty('--stop', `${Math.min(BAR_HEIGHT, window.innerHeight - element.offsetHeight - DOCK_HEIGHT)}px`);
    place();
    const observer = new ResizeObserver(place);
    observer.observe(element);
    window.addEventListener('resize', place);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
    };
  }, []);

  return (
    <section ref={column} className="block skills" id={sectionAnchor('competences')} data-chapter="tests" aria-labelledby="skills-title" tabIndex={-1}>
      <header className="block-head"><h2 id="skills-title">{t('skills')}</h2></header>
      <ul>
        {sortSkills(SKILLS, order).map((skill) => {
          const mastery = isFlagged(data, skill.key) ? Math.min(2, skillMultiplier(data, skill.key)) : 0;
          return (
            <li key={skill.key} data-skill={skill.key} data-ability={skill.ability}>
              <CheckDie label={t(skill.labelKey)} bonus={skillBonus(data, skill)} />
              <span className="skill-name">{t(skill.labelKey)}</span>
              <Mastery level={mastery} />
              <span className="skill-ability">{t(ABILITIES.find(({ key }) => key === skill.ability)!.shortKey)}</span>
            </li>
          );
        })}
      </ul>
      <footer>
        <button type="button" className="quiet" onClick={() => update('tri_competences', order === 'name' ? 'ability' : 'name')}>{t(order === 'name' ? 'sortByAbility' : 'sortByName')}</button>
        <button type="button" className="quiet" aria-label={t('editNamed', { name: t('skills') })} onClick={() => edit({ kind: 'skills' })}>{t('modify')}</button>
      </footer>
    </section>
  );
}
