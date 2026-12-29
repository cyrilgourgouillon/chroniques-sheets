import { LevelPortrait } from '@/features/appearance';
import {
  abilityModifier, afterLevelUp, averageHitDie, characterLevel, formatModifier, HIT_DIE_SIZES, levelChoices, levelHitPoints, nextLevel,
} from '@/features/character/model';
import { DieShape, useDice } from '@/features/dice';
import { castsSpells } from '@/features/magic/model';
import { t } from '@/shared/i18n';
import { ABILITIES } from '@/shared/sheet/abilities';
import type { EditTarget } from '@/shared/sheet/editing';
import type { RowListKey } from '@/shared/sheet/rowLists';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  Choice, Line, Section, Stepper,
} from '../fields';
import Gains from '../Gains';
import { hasOwnSlots, levelChanges } from '../model/levelChanges';

/** The hit points of the level about to be taken, as the player sets them. */
export interface LevelDraft {
  sides: number;
  hitPoints: string;
}

export const levelDraftHitPoints = ({ hitPoints }: LevelDraft) => Math.max(0, Number.parseInt(hitPoints, 10) || 0);

/** A level says what it changes before it is taken. The hit points are the only choice it asks for. */
export function LevelUpPanel({ draft, onChange }: { draft: LevelDraft; onChange: (draft: LevelDraft) => void }) {
  const { data } = useSheet();
  const { rollExpression, rolling } = useDice();
  const next = nextLevel(data);
  if (next === null) return <Section><p className="aside">{t('highestLevel')}</p></Section>;
  const { sides } = draft;
  const modifier = abilityModifier(data.constitution);
  const average = levelHitPoints(data, averageHitDie(sides));
  const expression = `1d${sides}${formatModifier(modifier).replace('−', '-')}`;
  const setHitPoints = (hitPoints: number) => onChange({ sides, hitPoints: String(hitPoints) });
  return (
    <>
      <Section title={t('hitPointsToGain')}>
        <Choice
          label={t('hitDieOfLevel')}
          value={String(sides)}
          options={HIT_DIE_SIZES.map((size) => ({
            value: String(size), label: `d${size}`, data: { sides: size }, mark: <DieShape sides={size} />,
          }))}
          onPick={(size) => onChange({ sides: Number(size), hitPoints: String(levelHitPoints(data, averageHitDie(Number(size)))) })}
        />
        <div className="two-ways">
          <button type="button" onClick={() => setHitPoints(average)}>{t('takeAverage', { value: average })}</button>
          <button
            type="button"
            data-sides={sides}
            disabled={rolling}
            onClick={() => rollExpression(expression, {
              name: t('hitPointRoll', { level: next }), fromSheet: true, isFinal: true, onReveal: ({ total }) => setHitPoints(Math.max(1, total)),
            })}
          >
            <DieShape sides={sides} />
            {t('rollForHitPoints', { expression: expression.replace('-', '−') })}
          </button>
        </div>
        <Line label={t('hitPointsGained')}><Stepper label={t('hitPointsGained')} value={draft.hitPoints} onChange={(hitPoints) => onChange({ sides, hitPoints })} /></Line>
        <p className="aside">{t('hitPointsGainedHint', { modifier: formatModifier(modifier) })}</p>
      </Section>
      <Section title={t('levelBrings', { level: next })}>
        <Gains changes={levelChanges(data, afterLevelUp(data, { sides, hitPoints: levelDraftHitPoints(draft) }))} />
      </Section>
    </>
  );
}

interface LevelGainedPanelProps {
  /** Just taken, not found again on the way back from what it leaves to choose. */
  isNew: boolean;
  goTo: (target: EditTarget) => void;
  onAddRow: (list: RowListKey) => void;
}

/** The level is taken. What only the player can decide is one click away, and leads back here. */
export function LevelGainedPanel({ isNew, goTo, onAddRow }: LevelGainedPanelProps) {
  const { data } = useSheet();
  const level = characterLevel(data);
  const { improvement, hasSeveralClasses, subclass } = levelChoices(data);
  const choices = [
    ...(subclass ? [{
      label: t('chooseSubclass'), hint: t('chooseSubclassHint'), leadsTo: 'identity', onPick: () => goTo({ kind: 'identity' }),
    }] : []),
    ...(improvement ? [{
      label: t('chooseImprovement'),
      hint: hasSeveralClasses ? t('chooseImprovementMaybe') : t('chooseImprovementHint'),
      leadsTo: 'ability',
      onPick: () => goTo({ kind: 'ability', ability: ABILITIES[0].key }),
    }] : []),
    {
      label: t('chooseFeature'), hint: t('chooseFeatureHint', { level }), leadsTo: 'capacites', onPick: () => onAddRow('capacites'),
    },
    ...(castsSpells(data) ? [{
      label: t('chooseSpell'), hint: t('chooseSpellHint'), leadsTo: 'sorts', onPick: () => onAddRow('sorts'),
    }] : []),
    ...(hasOwnSlots(data) ? [{
      label: t('checkSlots'), hint: t('checkSlotsHint'), leadsTo: 'slots', onPick: () => goTo({ kind: 'slots' }),
    }] : []),
  ];
  return (
    <>
      <LevelPortrait data={data} level={level} isNew={isNew} />
      <Section title={t('stillToChoose')}>
        <ul className="to-choose">
          {choices.map(({
            label, hint, leadsTo, onPick,
          }) => (
            <li key={label}>
              <button type="button" data-leads-to={leadsTo} onClick={onPick}>
                <b>{label}</b>
                <small>{hint}</small>
              </button>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
