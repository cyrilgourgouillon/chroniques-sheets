import { AvatarEditor } from '@/features/appearance';
import {
  abilityModifier, derivedInitiative, derivedPassivePerception, derivedProficiencyBonus, isFlagged, nextLevel, savingThrowBonus, skillBonus, skillMultiplier,
} from '@/features/character/model';
import { ARMOR_FIELDS, PROFICIENCY_FIELDS, STORY_FIELDS } from '@/features/character/model/storyFields';
import { CopyPortrait } from '@/features/companions';
import { DieShape } from '@/features/dice';
import { t } from '@/shared/i18n';
import { ABILITIES, SKILLS, sortSkills } from '@/shared/sheet/abilities';
import { MAX_CHARACTER_LEVEL, MIN_CHARACTER_LEVEL } from '@/shared/sheet/character';
import type { EditTarget } from '@/shared/sheet/editing';
import { useSheet, useSheetField } from '@/shared/sheet/SheetContext';
import { formatModifier } from '@/shared/utils/formatModifier';
import {
  AutoLine, Choice, FlagSwitch, NumberLine, Section, Stepper, TextLine, Toggles, Write,
} from '../fields';
import { abilityOptions } from './abilityOptions';

type GoTo = (target: EditTarget) => void;

export function IdentityPanel({ goTo }: { goTo: GoTo }) {
  const { data } = useSheet();
  const next = nextLevel(data);
  const elsewhere = [
    { label: t('hitPointsLabel'), target: { kind: 'hitPoints' } },
    { label: t('defenseAndSpeed'), target: { kind: 'defense' } },
    { label: t('abilityScores'), target: { kind: 'ability', ability: ABILITIES[0].key } },
    { label: t('skills'), target: { kind: 'skills' } },
    { label: t('portrait'), target: { kind: 'portrait' } },
    { label: t('personality'), target: { kind: 'story' } },
  ] as const satisfies readonly { label: string; target: EditTarget }[];
  return (
    <>
      <Section>
        <TextLine label={t('characterClass')} field="classe" placeholder={t('classHint')} />
        <TextLine label={t('subclass')} field="sous_classe" placeholder={t('subclassHint')} />
        <NumberLine label={t('level')} field="niveau" min={MIN_CHARACTER_LEVEL} max={MAX_CHARACTER_LEVEL} placeholder="1" />
        {next && <button type="button" className="secondary" data-leads-to="levelUp" onClick={() => goTo({ kind: 'levelUp' })}>{t('levelUpTo', { level: next })}</button>}
        <TextLine label={t('paletteExperience')} field="px" placeholder="0" />
      </Section>
      <Section>
        <TextLine label={t('species')} field="espece" placeholder={t('speciesHint')} />
        <TextLine label={t('characterBackground')} field="historique" placeholder={t('backgroundHint')} />
        <TextLine label={t('alignment')} field="alignement" placeholder={t('alignmentHint')} />
      </Section>
      <nav className="elsewhere" aria-label={t('otherCharacterSettings')}>
        {elsewhere.map(({ label, target }) => <button key={label} type="button" data-leads-to={target.kind} onClick={() => goTo(target)}>{label}</button>)}
      </nav>
    </>
  );
}

export function PortraitPanel() {
  return (
    <>
      <AvatarEditor share={<CopyPortrait />} />
      <Section><Write label={t('appearance')} field="apparence" placeholder={t('appearanceHint')} /></Section>
    </>
  );
}

export function HitPointsPanel() {
  return (
    <>
      <Section>
        <NumberLine label={t('maximumPoints')} field="points_vie_max" />
        <NumberLine label={t('currentPoints')} field="points_vie_actuel" />
        <NumberLine label={t('temporary')} field="points_vie_temp" />
      </Section>
      <Section title={t('hitDice')}>
        <TextLine label={t('hitDiceTotal')} field="des_vie_max" placeholder="5d8" />
        <TextLine label={t('hitDiceRemaining')} field="des_vie" placeholder="5d8" />
      </Section>
    </>
  );
}

export function DefensePanel() {
  const { data } = useSheet();
  return (
    <>
      <Section>
        <NumberLine label={t('armorClass')} field="classe_armure" placeholder="10" />
        <FlagSwitch field="bouclier" label={t('shieldEquipped')} hint={t('shieldHint')} />
      </Section>
      <Section>
        <TextLine label={t('speed')} field="vitesse" placeholder={t('speedHint')} />
        <TextLine label={t('size')} field="taille" placeholder="M" />
      </Section>
      <Section title={t('computedBySheet')}>
        <AutoLine label={t('initiative')} field="initiative" computed={formatModifier(derivedInitiative(data))} />
        <AutoLine label={t('passivePerception')} field="perception_passive" computed={String(derivedPassivePerception(data))} />
        <AutoLine label={t('proficiencyBonus')} field="bonus_maitrise" computed={formatModifier(derivedProficiencyBonus(data))} />
      </Section>
    </>
  );
}

export function AbilityPanel({ ability, goTo }: { ability: string; goTo: GoTo }) {
  const { data } = useSheet();
  const [score, setScore] = useSheetField(ability);
  const known = ABILITIES.find(({ key }) => key === ability) ?? ABILITIES[0];
  const label = t(known.labelKey);
  const modifier = formatModifier(abilityModifier(data[ability]));
  return (
    <>
      <Choice label={t('abilityToEdit')} value={ability} options={abilityOptions(data)} onPick={(key) => goTo({ kind: 'ability', ability: key })} />
      <Section>
        <div className="score" data-ability={ability}>
          <Stepper label={t('scoreOf', { ability: label })} value={score} max={30} placeholder="10" onChange={setScore} />
          <div className="score-result" aria-live="polite">
            <DieShape sides={20} />
            <b>{modifier}</b>
          </div>
        </div>
        <p className="aside">{t('scoreGives', { modifier, ability: label })}</p>
      </Section>
      <Section>
        <FlagSwitch field={`save_${ability}`} label={t('proficientSave')} hint={t('saveBonusIs', { value: formatModifier(savingThrowBonus(data, ability)) })} />
      </Section>
    </>
  );
}

export function SkillsPanel() {
  const { data, apply } = useSheet();
  return (
    <div className="skill-lines">
      {sortSkills(SKILLS, data.tri_competences === 'ability' ? 'ability' : 'name').map((skill) => (
        <div key={skill.key}>
          <span>
            <b>{t(skill.labelKey)}</b>
            <small>{formatModifier(skillBonus(data, skill))}</small>
          </span>
          <Choice
            label={t(skill.labelKey)}
            value={isFlagged(data, skill.key) ? String(Math.min(2, skillMultiplier(data, skill.key))) : '0'}
            options={[{ value: '0', label: t('no') }, { value: '1', label: t('proficiencyLabel') }, { value: '2', label: t('expertise') }]}
            onPick={(value) => apply((sheet) => ({ ...sheet, [skill.key]: String(value !== '0'), [`${skill.key}_particularite`]: value === '0' ? '1' : value }))}
          />
        </div>
      ))}
    </div>
  );
}

export function StoryPanel() {
  return STORY_FIELDS.map(({ field, labelKey, hintKey }) => <Section key={field}><Write label={t(labelKey)} field={field} placeholder={t(hintKey)} /></Section>);
}

export function ProficienciesPanel() {
  return (
    <>
      <Section title={t('armorQuestion')}><Toggles items={ARMOR_FIELDS.map(({ field, labelKey }) => ({ field, label: t(labelKey) }))} /></Section>
      {PROFICIENCY_FIELDS.map(({ field, labelKey, hintKey }) => <Section key={field}><Write label={t(labelKey)} field={field} placeholder={t(hintKey)} /></Section>)}
    </>
  );
}
