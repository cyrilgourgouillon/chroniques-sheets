import type { ReactNode } from 'react';
import { t } from '@/shared/i18n';
import type {
  Roll, RolledDice, RollTarget, Strike,
} from '../model/dice';
import { allowsAdvantage } from '../model/dice';
import { ROLL_MODES } from '../model/diceTypes';
import { placeOfStrike } from '../model/reroll';
import { followUpLabel, successText, targetText } from '../model/rollText';
import { DEFAULT_DICE_SET, type DiceSetId } from '../model/diceSets';
import type { CardSide } from '../scene/diceThrow';
import DieShape from './DieShape';
import { FallenDice, type DicePicker } from './RollResult';
import SetEmblem from './SetEmblem';
import SetNumber from './SetNumber';

/** More dice than this are on the table already: their formula says enough. */
const MOST_LISTED_DICE = 10;

/** A total, and what makes it up when it is not the die itself. */
function Total({
  label, result, formula, set, pick, first,
}: { label?: string; result: RolledDice; formula?: string; set: DiceSetId; pick?: DicePicker; first?: number }) {
  const { total, dice, modifier } = result;
  // Without dice on the table, those of the card are the only ones to pick.
  const isOnlyWay = pick && !pick.isDouble;
  const speaksForItself = dice.length === 1 && !modifier && !dice[0].former && !isOnlyWay;
  return (
    <div>
      {label && <span>{label}</span>}
      <strong className="dice-flash-total" data-long={String(total).length > 3 || undefined}><SetNumber set={set} value={total} /></strong>
      {!speaksForItself && (dice.length > MOST_LISTED_DICE && !isOnlyWay ? formula && <small>{formula}</small> : <FallenDice dice={dice} modifier={modifier} pick={pick} first={first} />)}
    </div>
  );
}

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

/** The name of what was thrown. The Gems have the band of the sheet; the other sets sign theirs. */
export function CardTitle({ set, children }: { set: DiceSetId; children: ReactNode }) {
  return (
    <header aria-hidden="true">
      {set !== DEFAULT_DICE_SET && <SetEmblem set={set} />}
      {children}
    </header>
  );
}

/** The result, as a small block of the sheet, in the matter of the dice. Screen readers get it from the announcement instead. */
export default function ThrowResultCard({
  roll, side, set, pick, onDress, onFollowUp, children,
}: { roll: Roll; side: CardSide; set: DiceSetId; pick?: DicePicker; onDress?: (card: HTMLElement | null) => void; onFollowUp: () => void; children?: ReactNode }) {
  const {
    request, critical, damage, followUp, strikes, success,
  } = roll;
  const { target } = request;
  const mode = ROLL_MODES.find(({ value }) => value === request.mode && value !== 'normal');
  const isHidden = !pick || pick.isDouble;
  return (
    <div ref={onDress} className="dice-flash-result" data-side={side} data-set={set}>
      {critical && (
        <div className="dice-critical-title" aria-hidden="true">
          <span>{t(critical === 'reussite' ? 'criticalHitTitle' : 'criticalFailureTitle')}</span>
        </div>
      )}
      <div className="result-card">
        <CardTitle set={set}>
          {request.name || request.formula}
          {(mode || target) && <small>{[mode && t(mode.labelKey), target && targetText(target)].filter(Boolean).join(', ')}</small>}
        </CardTitle>
        {strikes ? (
          <div aria-hidden={isHidden || undefined}>
            {damage && (
              <div className="strikes-heads">
                <span>{t('attack')}</span>
                <span>{t('damage')}</span>
              </div>
            )}
            <Strikes strikes={strikes} target={target} pick={pick} />
            {/* Without an armor class, only the table knows which ones hit. */}
            {damage && <SeriesTotal label={t(target ? 'strikesTotal' : 'strikesIfAllHit')} total={damage.total} />}
            {/* Dice that are not checks add up. */}
            {!damage && !target && !allowsAdvantage(request.expression) && <SeriesTotal label={t('strikesSum')} total={roll.total} />}
          </div>
        ) : (
          <div className="result-totals" aria-hidden={isHidden || undefined}>
            <Total label={damage && t('attack')} result={roll} formula={request.name && request.formula} set={set} pick={pick} />
            {damage && <Total label={t('damage')} result={damage} formula={request.damage?.normal.formula} set={set} pick={pick} first={roll.dice.length} />}
          </div>
        )}
        {target && success !== undefined && <p className="result-verdict" data-success={success || undefined} aria-hidden="true">{successText(success, target)}</p>}
        {followUp && (
          <button type="button" className="primary dice-follow-up" onClick={onFollowUp}>
            <DieShape sides={20} facets />
            {followUpLabel(roll)}
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
