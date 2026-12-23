import {
  currentRound, endFight, endingText, isPartSpent, nextTurn, startFight, TURN_PARTS, withPart, type TurnPart,
} from '@/features/character/model';
import { t, type TranslationKey } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { NotifyStatus } from '@/shared/types/status';
import Icon from '@/shared/ui/common/Icon';

/** A shape and a colour each, always with its name. */
const PARTS: Record<TurnPart, { labelKey: TranslationKey; nameKey?: TranslationKey; shape: string }> = {
  action: { labelKey: 'action', shape: 'M10 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16Z' },
  bonus: { labelKey: 'bonusShort', nameKey: 'bonusAction', shape: 'M10 2.2 18.6 17H1.4Z' },
  reaction: { labelKey: 'reaction', shape: 'm10 1.4 8.6 8.6-8.6 8.6L1.4 10Z' },
};

/** Follows the fight, for those who want to: nothing of it shows before that. */
export function FightButton() {
  const { data, apply } = useSheet();
  const isFighting = currentRound(data) !== null;
  return (
    <button type="button" className="fact-button fight-button" aria-pressed={isFighting} title={t('fightHint')} onClick={() => apply(isFighting ? endFight : startFight)}>
      <Icon name="combat" />
      {t(isFighting ? 'endFight' : 'startFight')}
    </button>
  );
}

/** The turn in hand, above the dice: what is left of it, and the next one. */
export default function TurnTracker({ notify }: { notify: NotifyStatus }) {
  const { data, apply } = useSheet();
  const round = currentRound(data);
  if (round === null) return null;
  const goOn = () => {
    const ended = endingText(data);
    apply(nextTurn);
    if (ended) notify(ended, 'info');
  };
  return (
    <section className="turn" aria-label={t('turnTracker')}>
      <p className="turn-round" aria-live="polite">
        <span>{t('round')}</span>
        <b>{round}</b>
      </p>
      <div className="turn-parts" role="group" aria-label={t('turnLeft')}>
        {TURN_PARTS.map((part) => {
          const { labelKey, nameKey = labelKey, shape } = PARTS[part];
          const isSpent = isPartSpent(data, part);
          return (
            <button key={part} type="button" data-part={part} data-spent={isSpent || undefined} aria-pressed={isSpent} title={t(isSpent ? 'giveBack' : 'spend')} aria-label={t(isSpent ? 'partSpent' : 'partLeft', { name: t(nameKey) })} onClick={() => apply((sheet) => withPart(sheet, part, !isSpent))}>
              <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d={shape} /></svg>
              <span>{t(labelKey)}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className="turn-next" onClick={goOn}>{t('nextTurn')}</button>
      <button type="button" className="turn-end" aria-label={t('endFight')} title={t('endFight')} onClick={() => apply(endFight)}><Icon name="close" /></button>
    </section>
  );
}
