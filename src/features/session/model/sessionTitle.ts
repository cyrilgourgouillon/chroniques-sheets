import type { TranslationKey } from '@/shared/i18n';
import type { SessionStats } from './sessionStats';

export interface SessionTitle {
  titleKey: TranslationKey;
  reasonKey: TranslationKey;
}

/** Below this, an average of d20 says nothing. */
const ENOUGH_CHECKS = 8;
const EXPECTED = 10.5;
const COPPER_PER_GOLD = 100;

export const averageCheck = ({ d20Count, d20Total }: SessionStats) => (d20Count ? d20Total / d20Count : null);

/** Every title with how well it fits, from what the session was like. The names suit anyone. */
function candidates(stats: SessionStats, { level, maximum }: { level: number; maximum: number }): (SessionTitle & { fit: number })[] {
  const {
    triumphs, failures, d20Count, falls, damageDealt, damageTaken, healed, slots, rounds, copper, rolls,
  } = stats;
  const luck = d20Count >= ENOUGH_CHECKS ? (averageCheck(stats) ?? EXPECTED) - EXPECTED : 0;
  const gold = copper / COPPER_PER_GOLD;
  return [
    { titleKey: 'titleDarling', reasonKey: 'reasonDarling', fit: triumphs >= 2 && triumphs > failures ? triumphs * 3 : 0 },
    { titleKey: 'titleScapegoat', reasonKey: 'reasonScapegoat', fit: failures >= 2 && failures > triumphs ? failures * 3 : 0 },
    { titleKey: 'titleLucky', reasonKey: 'reasonAverage', fit: luck >= 2 ? luck * 2 : 0 },
    { titleKey: 'titleUnlucky', reasonKey: 'reasonAverage', fit: luck <= -2 ? -luck * 2 : 0 },
    { titleKey: 'titleUnkillable', reasonKey: falls > 1 ? 'reasonUnkillableTimes' : 'reasonUnkillable', fit: falls ? 5 + falls * 3 : 0 },
    { titleKey: 'titlePunchingBag', reasonKey: 'reasonPunchingBag', fit: maximum && damageTaken >= maximum ? (damageTaken / maximum) * 5 : 0 },
    { titleKey: 'titleForceOfNature', reasonKey: 'reasonForceOfNature', fit: damageDealt >= 10 + 5 * level ? (damageDealt / (10 + 5 * level)) * 3 : 0 },
    { titleKey: 'titleLifeline', reasonKey: 'reasonLifeline', fit: maximum && healed >= maximum ? (healed / maximum) * 4 : 0 },
    { titleKey: 'titleSpellMill', reasonKey: 'reasonSpellMill', fit: slots >= 4 ? slots * 0.9 : 0 },
    { titleKey: 'titleTireless', reasonKey: 'reasonTireless', fit: rounds >= 8 ? rounds * 0.5 : 0 },
    { titleKey: 'titleSpender', reasonKey: 'reasonGold', fit: gold <= -50 ? 4 : 0 },
    { titleKey: 'titleTreasure', reasonKey: 'reasonGold', fit: gold >= 50 ? 4 : 0 },
    { titleKey: 'titleJack', reasonKey: 'reasonJack', fit: rolls ? 1 : 0.5 },
  ];
}

/** The title of the session: what stood out the most. */
export function sessionTitle(stats: SessionStats, character: { level: number; maximum: number }): SessionTitle {
  const [{ titleKey, reasonKey }] = candidates(stats, character).sort((one, other) => other.fit - one.fit);
  return { titleKey, reasonKey };
}
