import { useEffect, useState } from 'react';
import {
  bedOf, Campfire, DAY_SIGHTS, friendOf, Halt, NIGHT_SIGHTS, sightOf,
} from '@/features/appearance';
import {
  afterHitDie, afterLongRest, afterShortRest, HIT_DIE_FIELD, HIT_DIE_SIZES, hitDieExpression, hitDieSides, maxHitDice, remainingHitDice,
} from '@/features/character/model';
import {
  nearnessOfCat, NIGHTS_BEFORE_CAT, remember, useCat, useCollection, type Keepsake,
} from '@/features/collection';
import { DieShape, useDice, useThrowShown } from '@/features/dice';
import { t } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import { nameOf, readCompanions } from '@/shared/sheet/companions';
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
          isFinal: true,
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

/** What this rest shows, if anything. It goes into the notebook, and the same rest shows it again. The plain sheet only knows ordinary ones. */
function useSight<Sight extends Keepsake>(sights: readonly Sight[], kind: 'long' | 'short') {
  const { data } = useSheet();
  const { deeds: { nights = 0 }, memories, lastSight } = useCollection();
  const { plainSheet } = usePreferences();
  const who = fieldText(data.nom_personnage);
  const [moment] = useState(() => `${kind}|${seedOf(data, nights)}`);
  const [sight] = useState(() => {
    if (plainSheet) return null;
    return (lastSight?.moment === moment && sights.find((known) => known === lastSight.sight)) || sightOf(sights, moment, (known) => memories[known] !== undefined);
  });
  useEffect(() => { if (sight) remember(sight, who, moment); }, [sight, who, moment]);
  return {
    sight, who, nights, plainSheet,
  };
}

/** Who comes along, if there is anybody. The same until the panel closes. */
function useFriend(kind: 'long' | 'short', nights: number) {
  const { data } = useSheet();
  return useState(() => friendOf(readCompanions(data), `${kind}|${seedOf(data, nights)}`))[0];
}

function LongRestScene({ onCat }: { onCat: () => void }) {
  const { data } = useSheet();
  const cat = useCat();
  const {
    sight, who, nights, plainSheet,
  } = useSight(NIGHT_SIGHTS, 'long');
  // The night it joins, it is still shy.
  const [bed] = useState(() => (nights > NIGHTS_BEFORE_CAT ? bedOf(seedOf(data, nights)) : 'fire'));
  const friend = useFriend('long', nights);
  return (
    <>
      <Campfire
        data={data}
        cat={cat}
        bed={bed}
        watcher={plainSheet ? undefined : nearnessOfCat(nights)}
        sight={sight}
        friend={friend}
        onCat={onCat}
        onTreat={plainSheet ? undefined : () => remember('marshmallow', who)}
      />
      {friend && <p className="aside rest-friend">{t('restCompanion', { name: nameOf(friend) })}</p>}
    </>
  );
}

function ShortRest({ onCat }: { onCat: () => void }) {
  const { data } = useSheet();
  const cat = useCat();
  const { sight, nights } = useSight(DAY_SIGHTS, 'short');
  const friend = useFriend('short', nights);
  const [spent, setSpent] = useState(0);
  const isThrowShown = useThrowShown();
  // Nobody would see a bite behind the dice: it waits for them to leave the table.
  const [bites, setBites] = useState(0);
  if (!isThrowShown && bites !== spent) setBites(spent);
  return (
    <>
      <Halt data={data} cat={cat} onCat={onCat} bites={bites} sight={sight} friend={friend} />
      {friend && <p className="aside rest-friend">{t('haltCompanion', { name: nameOf(friend) })}</p>}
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
