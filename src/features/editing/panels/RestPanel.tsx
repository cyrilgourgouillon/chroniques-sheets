import { useState } from 'react';
import {
  afterHitDie, afterLongRest, afterShortRest, HIT_DIE_FIELD, HIT_DIE_SIZES, hitDieExpression, hitDieSides, maxHitDice, remainingHitDice,
} from '@/features/character/model';
import { DieShape, useDice } from '@/features/dice';
import { t } from '@/shared/i18n';
import { readHitPoints } from '@/shared/sheet/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import { Choice, Line, Section } from '../fields';
import Gains from '../Gains';
import { restChanges } from '../model/restChanges';

/** Hit dice are spent one by one, and each heals as soon as it lands. */
function HitDice() {
  const { data, update, apply } = useSheet();
  const { rollExpression, rolling } = useDice();
  const [healed, setHealed] = useState<number | null>(null);
  const { current, maximum } = readHitPoints(data);
  const remaining = remainingHitDice(data);
  const expression = hitDieExpression(data);
  return (
    <Section title={t('restHeal')}>
      <Line label={t('hitPointsLabel')}><b>{`${current} / ${maximum ?? '?'}`}</b></Line>
      <Line label={t('hitDice')}><b>{`${remaining} / ${maxHitDice(data)}`}</b></Line>
      <Choice
        label={t('hitDieSize')}
        value={String(hitDieSides(data))}
        options={HIT_DIE_SIZES.map((sides) => ({
          value: String(sides), label: `d${sides}`, sides, mark: <DieShape sides={sides} />,
        }))}
        onPick={(sides) => update(HIT_DIE_FIELD, sides)}
      />
      <button
        type="button"
        className="primary"
        disabled={!remaining || rolling}
        onClick={() => rollExpression(expression, {
          name: t('hitDie'),
          onReveal: ({ total }) => {
            setHealed(Math.max(1, total));
            apply((sheet) => afterHitDie(sheet, total));
          },
        })}
      >
        <DieShape sides={hitDieSides(data)} />
        {t('rollHitDie', { expression: expression.replace('-', '−') })}
      </button>
      <p className="aside" role="status">{healed === null ? '' : t('hitDieHealed', { amount: healed })}</p>
    </Section>
  );
}

/** A rest says what it gives back before it is taken. */
export default function RestPanel({ long }: { long: boolean }) {
  const { data } = useSheet();
  const changes = restChanges(data, (long ? afterLongRest : afterShortRest)(data));
  return (
    <>
      {!long && <HitDice />}
      <Section title={t(changes.length ? 'restGives' : 'restGivesNothing')}>
        {changes.length > 0 && <Gains changes={changes} />}
      </Section>
    </>
  );
}
