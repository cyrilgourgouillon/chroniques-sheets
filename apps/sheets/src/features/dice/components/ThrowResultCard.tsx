import type { ReactNode } from 'react';
import { t } from '@/shared/i18n';
import {
  type Roll, type RollTarget, type Strike, allowsAdvantage, placeOfStrike,
} from '@chroniques/dice-core';
import type { DiceSetId } from '@chroniques/dice-3d';
import type { CardSide } from '@chroniques/dice-3d/throw';
import {
  DieShape, FallenDice, RollCard, type DicePicker,
} from '@chroniques/dice-react';
import { followUpLabel, successText, targetText } from '../model/rollText';
import { ROLL_MODES } from '../model/diceTypes';

/** More dice than this are on the table already: their formula says enough. */
const MOST_LISTED_DICE = 10;

/**
 * A series, one roll to a line. What is said out loud is at both ends, one column for the attacks and one for what they
 * deal, and the dice that explain it are in between.
 */
function Strikes({ strikes, target, pick }: { strikes: Strike[]; target?: RollTarget; pick?: DicePicker }) {
  const isOnlyWay = pick && !pick.isDouble;
  return (
    <ol className="strikes">
      {strikes.map(({
        result, critical, success, damage,
      }, index) => {
        const isMissed = success === false || critical === 'echec';
        const first = placeOfStrike(strikes, index);
        let verdict = target && success !== undefined && successText(success, target);
        if (isMissed) verdict = target ? successText(false, target) : t('criticalFailure');
        return (
          <li key={index} data-critique={critical ?? undefined} data-missed={isMissed || undefined}>
            <strong>{result.total}</strong>
            <span className="strike-dice">
              <FallenDice dice={result.dice} modifier={0} pick={pick} first={first.attack} />
              {critical === 'reussite' && <em>{t('criticalSuccess')}</em>}
            </span>
            {damage ? (
              <>
                <span>{(damage.dice.length <= MOST_LISTED_DICE || isOnlyWay) && <FallenDice dice={damage.dice} modifier={0} pick={pick} first={first.damage} />}</span>
                <strong>{damage.total}</strong>
              </>
            ) : <span className="strike-verdict">{verdict}</span>}
          </li>
        );
      })}
    </ol>
  );
}

function SeriesTotal({ label, total }: { label: string; total: number }) {
  return (
    <p className="strikes-total">
      <span>{label}</span>
      <strong>{total}</strong>
    </p>
  );
}

interface ThrowResultProps {
  roll: Roll;
  side?: CardSide;
  set: DiceSetId;
  pick?: Omit<DicePicker, 'label'>;
  onFollowUp: () => void;
  children?: ReactNode;
}

export default function ThrowResultCard({
  roll, side, set, pick, onFollowUp, children,
}: ThrowResultProps) {
  const {
    request, critical, damage, followUp, strikes, success,
  } = roll;
  const { target } = request;
  const mode = ROLL_MODES.find(({ value }) => value === request.mode && value !== 'normal');
  const picker: DicePicker | undefined = pick && { ...pick, label: (sides, value) => t('rerollThisDie', { sides, value }) };
  const series = strikes && (
    <>
      {damage && (
        <div className="strikes-heads">
          <span>{t('attack')}</span>
          <span>{t('damage')}</span>
        </div>
      )}
      <Strikes strikes={strikes} target={target} pick={picker} />
      {/* Without an armor class, only the table knows which ones hit. */}
      {damage && <SeriesTotal label={t(target ? 'strikesTotal' : 'strikesIfAllHit')} total={damage.total} />}
      {/* Dice that are not checks add up. */}
      {!damage && !target && !allowsAdvantage(request.expression) && <SeriesTotal label={t('strikesSum')} total={roll.total} />}
    </>
  );
  return (
    <RollCard
      roll={roll}
      side={side}
      set={set}
      pick={picker}
      note={[mode && t(mode.labelKey), target && targetText(target)].filter(Boolean).join(', ')}
      criticalTitle={t(critical === 'reussite' ? 'criticalHitTitle' : 'criticalFailureTitle')}
      attackLabel={t('attack')}
      damageLabel={t('damage')}
      series={series}
    >
      {target && success !== undefined && <p className="result-verdict" data-success={success || undefined} aria-hidden={side ? true : undefined}>{successText(success, target)}</p>}
      {followUp && (
        <button type="button" className="primary dice-follow-up" onClick={onFollowUp}>
          <DieShape sides={20} facets />
          {followUpLabel(roll)}
        </button>
      )}
      {children}
    </RollCard>
  );
}
