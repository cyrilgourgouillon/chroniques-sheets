import { useMemo, useState, type ReactNode } from 'react';
import { abilityModifier, formatModifier } from '@/features/character/model';
import {
  countFinds, useCat, useCollection, useHasNotebook,
} from '@/features/collection';
import { DieShape } from '@/features/dice';
import { useArmedAction } from '@/shared/hooks/useArmedAction';
import {
  t, useLanguage, type Language, type TranslationKey,
} from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import Modal from '@/shared/ui/common/Modal';
import {
  abilitiesOf, alignmentOf, droughtChance, emptyTally, ENOUGH_D20, fairnessOf, favouriteDay, KNOWN_DICE, luckOf, pileOf, playerLevel, possessionsOf, readTally, streakOdds, writeTally, type Tally,
} from './model';

const PAIR_ODDS = 200;
const DOUBLE_ODDS = 400;
/** The widest gap that a bar shows, as a share of what the die is expected to give. */
const WIDEST_GAP = 0.2;

/** Figures as the reader writes them. */
function useFigures() {
  const language = useLanguage();
  return useMemo(() => {
    const figure = (value: number, digits = 0) => value.toLocaleString(language, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    return {
      figure,
      /** At most this many decimals, and none for nothing. */
      about: (value: number, digits = 1) => value.toLocaleString(language, { maximumFractionDigits: digits }),
      /** A chance, however small it is. */
      percent: (share: number) => (share * 100).toLocaleString(language, share < 0.1 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: 0 }),
      signed: (value: number, digits = 0) => `${value < 0 ? '−' : '+'}${figure(Math.abs(value), digits)}`,
    };
  }, [language]);
}

interface Fact {
  labelKey: TranslationKey;
  value: ReactNode;
  note?: string;
}

/** Only what has happened, except what has to be known even when it never did. */
const facts = (...rows: (Fact | false | 0 | '' | null | undefined)[]) => rows.filter((row): row is Fact => Boolean(row));

function Facts({ title, rows, children }: { title: string; rows: readonly Fact[]; children?: ReactNode }) {
  return (
    <section>
      <h3>{title}</h3>
      <dl>
        {rows.map(({ labelKey, value, note }) => (
          <div key={labelKey}>
            <dt>{t(labelKey)}</dt>
            <dd>
              {value}
              {/* A space, for the two not to be read as one number. */}
              {note && ' '}
              {note && <small>{note}</small>}
            </dd>
          </div>
        ))}
      </dl>
      {children}
    </section>
  );
}

/** The twenty faces side by side, against what an even share would give. */
function Faces({ tally }: { tally: Tally }) {
  const { figure, about, percent } = useFigures();
  const [shown, setShown] = useState<number | null>(null);
  const { faces } = tally;
  const { count, average, share } = luckOf(tally);
  const fairness = fairnessOf(tally);
  if (average === null) {
    return (
      <section>
        <h3>{t('statD20')}</h3>
        <p>{t('statNoD20')}</p>
      </section>
    );
  }
  const even = count / faces.length;
  const top = Math.max(...faces, even * 1.2);
  const saying = share === null ? t('statAverageOnly', { left: ENOUGH_D20 - count }) : t('statAverageLuck', { share: figure(share * 100) });
  return (
    <section>
      <h3>{t('statD20')}</h3>
      <p className="stat-luck">
        <b>{figure(average, 1)}</b>
        {` ${saying}`}
      </p>
      <div className="stat-faces" aria-hidden="true" onPointerLeave={() => setShown(null)}>
        <i className="stat-even" style={{ bottom: `${(even / top) * 100}%` }} />
        {faces.map((times, index) => (
          // eslint-disable-next-line react/no-array-index-key -- a face is its place
          <span key={index} data-shown={shown === index || undefined} onPointerEnter={() => setShown(index)} onPointerDown={() => setShown(index)}>
            <i style={{ height: `${(times / top) * 100}%` }} />
          </span>
        ))}
      </div>
      <p className="stat-axis" aria-hidden="true">{faces.map((_, index) => <span key={`${index + 1}`}>{index + 1}</span>)}</p>
      <table className="visually-hidden">
        <caption>{t('statFaces')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('statFaceColumn')}</th>
            <th scope="col">{t('statTimesColumn')}</th>
          </tr>
        </thead>
        <tbody>
          {faces.map((times, index) => (
            <tr key={`${index + 1}`}>
              <th scope="row">{index + 1}</th>
              <td>{times}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="stat-caption" aria-hidden="true">
        {shown === null ? t('statEvenShare', { count: about(even) }) : t('statFace', { face: shown + 1, count: figure(faces[shown]), share: about((faces[shown] / count) * 100) })}
      </p>
      {fairness && <p>{t(fairness.isSuspect ? 'statLoaded' : 'statFair', { distance: figure(fairness.distance, 1), share: percent(fairness.chance) })}</p>}
    </section>
  );
}

/** Each kind of die, its average, and how far it is from that of a fair one. */
function EachDie({ tally: { dice } }: { tally: Tally }) {
  const { figure, signed } = useFigures();
  const thrown = KNOWN_DICE.filter((sides) => dice[sides][0] > 0);
  if (!thrown.length) return null;
  return (
    <section>
      <h3>{t('statEachDie')}</h3>
      <table className="stat-dice">
        <thead>
          <tr>
            <th scope="col">{t('statDieColumn')}</th>
            <th scope="col">{t('statThrownColumn')}</th>
            <th scope="col">{t('statAverageColumn')}</th>
            <th scope="col" colSpan={2} className="stat-gap-title">{t('statGapColumn')}</th>
          </tr>
        </thead>
        <tbody>
          {thrown.map((sides) => {
            const [count, total] = dice[sides];
            const expected = (sides + 1) / 2;
            const gap = total / count - expected;
            const reach = Math.min(1, Math.abs(gap) / expected / WIDEST_GAP) * 50;
            return (
              <tr key={sides} data-few={count < ENOUGH_D20 || undefined}>
                <th scope="row">
                  <DieShape sides={sides} facets />
                  {`d${sides}`}
                </th>
                <td>{figure(count)}</td>
                <td>{figure(total / count, 1)}</td>
                <td>{signed(gap, 1)}</td>
                <td className="stat-gap" aria-hidden="true"><i style={{ width: `${reach}%`, [gap < 0 ? 'right' : 'left']: '50%' }} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="stat-caption">{t('statGapHint')}</p>
    </section>
  );
}

function Finds() {
  const collection = useCollection();
  const cat = useCat();
  const { figure } = useFigures();
  const { sights, dice, secrets } = countFinds(collection);
  const { race, memories, themes } = collection;
  return (
    <section>
      <h3>{t('statFinds')}</h3>
      <ul className="stat-finds">
        {([['notebookSights', sights], ['notebookDice', dice], ['notebookSecrets', secrets]] as const).map(([labelKey, { found, total }]) => (
          <li key={labelKey}>
            <span>{t(labelKey)}</span>
            <b>{`${found} / ${total}`}</b>
            <i aria-hidden="true"><i style={{ width: `${(found / total) * 100}%` }} /></i>
          </li>
        ))}
      </ul>
      <dl>
        {/* Nothing tells how many there are: some of them are still to be found. */}
        <div>
          <dt>{t('statThemes')}</dt>
          <dd>{Math.max(1, themes.length)}</dd>
        </div>
        {cat && (
          <div>
            <dt>{t('statCats')}</dt>
            <dd>
              {'1 '}
              {cat.name && <small>{cat.name}</small>}
            </dd>
          </div>
        )}
        {race && memories.race && (
          <div>
            <dt>{t('statRace')}</dt>
            <dd>
              {`${figure(race.metres)} m `}
              {race.who && <small>{race.who}</small>}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

const dayName = (day: number, language: Language) => new Date(2026, 0, 4 + day).toLocaleDateString(language, { weekday: 'long' });

/** The player, as the bestiary would tell of them: a block of statistics. */
function StatBlock({ tally }: { tally: Tally }) {
  const { data } = useSheet();
  const collection = useCollection();
  const language = useLanguage();
  const {
    figure, about, percent, signed,
  } = useFigures();
  const own = useMemo(() => possessionsOf(data), [data]);
  const { deeds } = collection;
  const done = (deed: keyof typeof deeds) => deeds[deed] ?? 0;
  const hasFinds = useHasNotebook();
  const { plainSheet } = usePreferences();
  /** What the notebook counts stands still with the plain sheet: it would be wrong before long. */
  const noted = (deed: keyof typeof deeds) => (plainSheet ? 0 : done(deed));
  const level = playerLevel(tally);
  const pile = pileOf(tally);
  const day = favouriteDay(tally);
  const name = fieldText(data.nom_personnage).trim() || t('unnamed');
  const cantrips = own.cantrips > 1 ? t('statCantrips', { count: own.cantrips }) : (own.cantrips === 1 && t('statCantrip')) || undefined;
  const odds = (count: number) => t('statOdds', { odds: figure(count) });
  const count = (labelKey: TranslationKey, value: number, note?: string): Fact | false => (value > 0 && { labelKey, value: figure(value), note });

  return (
    <article className="stat-block">
      <header>
        <h3>{t('statYou')}</h3>
        <p>{t('statKind', { level: level.level, alignment: t(alignmentOf(tally)) })}</p>
        <div className="stat-level" aria-hidden="true"><i style={{ width: level.next ? `${((level.experience - level.from) / (level.next - level.from)) * 100}%` : '100%' }} /></div>
        <p className="stat-caption">
          {level.next ? t('statExperience', { experience: figure(level.experience), left: figure(level.next - level.experience), next: level.level + 1 }) : t('statLastLevel', { experience: figure(level.experience) })}
        </p>
      </header>
      <ul className="stat-abilities">
        {abilitiesOf(tally, { handThrows: done('handThrows'), commands: done('commands'), nights: done('nights') }).map(({
          shortKey, labelKey, score, reasonKey, amount,
        }) => (
          <li key={shortKey}>
            <abbr title={t(labelKey)}>{t(shortKey)}</abbr>
            <b>
              {score}
              <span>{` (${formatModifier(abilityModifier(score))})`}</span>
            </b>
            <small>{amount === null ? t('charismaUnknown') : t(reasonKey, { amount: figure(amount) })}</small>
          </li>
        ))}
      </ul>
      <div className="stat-columns">
        <Facts
          title={t('statTable')}
          rows={facts(
            { labelKey: 'statDiceThrown', value: figure(tally.diceCount) },
            count('statRolls', tally.rolls, tally.days > 1 ? t('statPerDay', { count: about(tally.rolls / tally.days) }) : undefined),
            count('statPoints', tally.dicePoints),
            count('statHighest', tally.highest),
            tally.mostDice > 1 && { labelKey: 'statMostDice', value: t('statHandful', { count: figure(tally.mostDice) }) },
          )}
        >
          {tally.diceCount > 1 && <p className="stat-caption">{t('statPile', { height: pile.height < 1 ? `${figure(pile.height * 100)} cm` : `${about(pile.height)} m`, landmark: t(pile.key) })}</p>}
        </Facts>
        <Faces tally={tally} />
        <EachDie tally={tally} />
        <Facts
          title={t('statPairs')}
          rows={facts(
            { labelKey: 'statAdvantages', value: figure(tally.advantages) },
            { labelKey: 'statDisadvantages', value: figure(tally.disadvantages) },
            tally.pointsGained > 0 && { labelKey: 'statGained', value: signed(tally.pointsGained) },
            tally.pointsLost > 0 && { labelKey: 'statLost', value: signed(-tally.pointsLost) },
            count('statOnesErased', tally.onesErased),
            count('statTwentiesLost', tally.twentiesLost),
            count('statTwins', tally.twins),
          )}
        />
        <Facts
          title={t('statFate')}
          rows={facts(
            { labelKey: 'statRescues', value: figure(tally.rescues), note: odds(PAIR_ODDS) },
            { labelKey: 'statTragedies', value: figure(tally.tragedies), note: odds(PAIR_ODDS) },
            { labelKey: 'statDoubleOnes', value: figure(tally.doubleOnes), note: odds(DOUBLE_ODDS) },
            { labelKey: 'statDoubleTwenties', value: figure(tally.doubleTwenties), note: odds(DOUBLE_ODDS) },
            tally.longestStreak > 1 && { labelKey: 'statStreak', value: figure(tally.longestStreak), note: odds(streakOdds(tally.longestStreak)) },
            tally.longestDrought > 0 && { labelKey: 'statDrought', value: `${figure(tally.longestDrought)} d20`, note: t('statDroughtChance', { share: percent(droughtChance(tally.longestDrought)) }) },
            tally.drought > 0 && tally.drought < tally.longestDrought && { labelKey: 'statDroughtNow', value: `${figure(tally.drought)} d20` },
            count('statHighestBlows', noted('highestBlows')),
          )}
        >
          <p className="stat-caption">{t('statOddsHint')}</p>
        </Facts>
        <Facts
          title={t('statFights')}
          rows={facts(
            { labelKey: 'statTwenties', value: figure(Math.max(tally.triumphs, done('naturalTwenties'))) },
            { labelKey: 'statOnes', value: figure(Math.max(tally.failures, done('naturalOnes'))) },
            tally.bestHit && { labelKey: 'bestHit', value: figure(tally.bestHit.total), note: tally.bestHit.source },
            count('statDealt', tally.damageDealt),
            count('statTaken', tally.damageTaken),
            count('statHealed', tally.healed),
            count('statFalls', tally.falls),
            count('statDeathSaves', noted('deathSaves')),
            count('statFightCount', tally.fights),
            count('statRounds', tally.rounds),
            count('statSlots', tally.slots),
            count('statHeldSpells', noted('heldSpells')),
          )}
        />
        <Facts
          title={t('statCharacter', { name })}
          rows={facts(
            { labelKey: 'statWeapons', value: figure(own.weapons) },
            own.bestWeapon && { labelKey: 'statBestWeapon', value: own.bestWeapon.label, note: t('statBestWeaponNote', { average: about(own.bestWeapon.average) }) },
            count('statSpells', own.spells, cantrips),
            count('statFeatures', own.features),
            { labelKey: 'statSkills', value: `${own.skills.known} / ${own.skills.total}` },
            { labelKey: 'statBestSkill', value: t(own.bestSkill.labelKey), note: formatModifier(own.bestSkill.bonus) },
            count('statItems', own.items),
            count('openCompanions', own.companions),
            count('statCopper', own.copper, t('statCopperWeight', { weight: about(own.copperWeight) })),
            count('statWords', own.words, own.pages >= 1 ? t((language === 'fr' ? own.pages < 2 : about(own.pages) === '1') ? 'statPage' : 'statPages', { pages: about(own.pages) }) : undefined),
          )}
        />
        {hasFinds && <Finds />}
        <Facts
          title={t('statHabits')}
          rows={facts(
            { labelKey: 'statDays', value: figure(tally.days) },
            { labelKey: 'statSessions', value: figure(tally.sessions) },
            day !== null && { labelKey: 'statFavouriteDay', value: dayName(day, language), note: t(tally.week[day] === 1 ? 'statRollThatDay' : 'statRollsThatDay', { count: figure(tally.week[day]) }) },
            { labelKey: 'statAfterMidnight', value: figure(tally.afterMidnight) },
            count('statNights', noted('nights')),
            count('statHandThrows', noted('handThrows')),
            count('statCommands', noted('commands')),
            count('statTouches', noted('touches')),
          )}
        />
      </div>
    </article>
  );
}

/** Everything since the first die, next to the session that it outlives. */
export default function Statistics({ isOpen, onClose, onOpenSession }: { isOpen: boolean; onClose: () => void; onOpenSession: () => void }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('statistics')} className="app-modal--statistics">
      {isOpen && <Content onOpenSession={onOpenSession} />}
    </Modal>
  );
}

function Content({ onOpenSession }: { onOpenSession: () => void }) {
  const language = useLanguage();
  const [stored, setStored] = useState(readTally);
  const tally = useMemo(() => stored ?? emptyTally(Date.now()), [stored]);
  const { armed, trigger, disarm } = useArmedAction(() => {
    writeTally(null);
    setStored(null);
  });
  const since = new Date(tally.since).toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <>
      <StatBlock tally={tally} />
      <p className="hint">{stored ? t('statisticsHint', { date: since }) : t('statisticsNotYet')}</p>
      <footer className="app-modal-foot">
        {stored && <button type="button" className="secondary session-restart" data-armed={armed || undefined} onClick={trigger} onBlur={disarm}>{t(armed ? 'confirmForgetStatistics' : 'restartSession')}</button>}
        <button type="button" className="secondary" onClick={onOpenSession}>{t('sessionSummary')}</button>
      </footer>
    </>
  );
}
