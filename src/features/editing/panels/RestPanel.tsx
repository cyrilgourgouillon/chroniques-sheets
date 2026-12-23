import { useEffect, useState } from 'react';
import {
  Campfire, DAY_SIGHTS, Halt, NIGHT_SIGHTS, sightOf,
} from '@/features/appearance';
import {
  afterHitDie, afterLongRest, afterShortRest, HIT_DIE_FIELD, HIT_DIE_SIZES, hitDieExpression, hitDieSides, maxHitDice, remainingHitDice,
} from '@/features/character/model';
import {
  nearnessOfCat, remember, useCat, useCollection, type Keepsake,
} from '@/features/collection';
import { DieShape, useDice, useThrowShown } from '@/features/dice';
import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { readHitPoints } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import { useSheet } from '@/shared/sheet/SheetContext';
import { Choice, Line, Section } from '../fields';
import Gains from '../Gains';
import { restChanges } from '../model/restChanges';

/** Hit dice are spent one by one, and each heals as soon as it lands. */
function HitDice({ onHealed }: { onHealed: () => void }) {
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
          fromSheet: true,
          name: t('hitDie'),
          onReveal: ({ total }) => {
            setHealed(Math.max(1, total));
            onHealed();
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

/** The moment of the game when the rest begins, which decides what it may show. */
const seedOf = ({
  nom_personnage: name, points_vie_actuel: points, des_vie: dice, px,
}: SheetData, nights: number) => [name, points, dice, px, nights].join('|');

/** What this rest shows goes into the notebook. */
function useMemory(sight: Keepsake | null) {
  const { data } = useSheet();
  const who = fieldText(data.nom_personnage);
  useEffect(() => { if (sight) remember(sight, who); }, [sight, who]);
  return who;
}

function LongRestScene({ onCat }: { onCat: () => void }) {
  const { data } = useSheet();
  const cat = useCat();
  const { deeds: { nights = 0 } } = useCollection();
  const [sight] = useState(() => sightOf(NIGHT_SIGHTS, `long|${seedOf(data, nights)}`));
  const who = useMemory(sight);
  return <Campfire data={data} cat={cat} watcher={nearnessOfCat(nights)} sight={sight} onCat={onCat} onTreat={() => remember('marshmallow', who)} />;
}

function ShortRest({ onCat }: { onCat: () => void }) {
  const { data } = useSheet();
  const cat = useCat();
  const { deeds: { nights = 0 } } = useCollection();
  const [sight] = useState(() => sightOf(DAY_SIGHTS, `short|${seedOf(data, nights)}`));
  useMemory(sight);
  const [spent, setSpent] = useState(0);
  const isThrowShown = useThrowShown();
  // Nobody would see a bite behind the dice: it waits for them to leave the table.
  const [bites, setBites] = useState(0);
  if (!isThrowShown && bites !== spent) setBites(spent);
  return (
    <>
      <Halt data={data} cat={cat} onCat={onCat} bites={bites} sight={sight} />
      <HitDice onHealed={() => setSpent((count) => count + 1)} />
    </>
  );
}

/** A rest says what it gives back before it is taken. */
export default function RestPanel({ long, onCat }: { long: boolean; onCat: () => void }) {
  const { data } = useSheet();
  const changes = restChanges(data, (long ? afterLongRest : afterShortRest)(data));
  return (
    <>
      {long ? <LongRestScene onCat={onCat} /> : <ShortRest onCat={onCat} />}
      <Section title={t(changes.length ? 'restGives' : 'restGivesNothing')}>
        {changes.length > 0 && <Gains changes={changes} />}
      </Section>
    </>
  );
}
