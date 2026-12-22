import { t } from '@/shared/i18n';
import type { Roll } from '../model/dice';
import { followUpLabel } from '../model/rollText';
import type { CardSide } from '../scene/diceThrow';
import DieIcon from './DieIcon';

function Total({ value, share = 1 }: { value: number; share?: number }) {
  const total = String(value);
  return (
    <div
      className="dice-flash-total"
      style={{ fontSize: `min(clamp(44px, 10vmin, 68px), calc((100vw - 72px) * ${(1.5 * share) / total.length}))` }}
    >
      {total}
    </div>
  );
}

/** The result in large type. Screen readers get it from the announcement instead. */
export default function ThrowResultCard({ roll, side, onFollowUp }: { roll: Roll; side: CardSide; onFollowUp: () => void }) {
  const {
    request, total, critical, damage, followUp,
  } = roll;
  return (
    <div className="dice-flash-result" data-side={side}>
      {critical && (
        <div className="dice-critical-title" aria-hidden="true">
          <span>{t(critical === 'reussite' ? 'criticalHitTitle' : 'criticalFailureTitle')}</span>
        </div>
      )}
      <div className="dice-flash-label" aria-hidden="true">
        {[request.name, damage ? '' : request.formula].filter(Boolean).join(' · ')}
      </div>
      {damage ? (
        <div className="dice-flash-pair" aria-hidden="true">
          <div>
            <span>{`${t('attack')} ${request.formula}`}</span>
            <Total value={total} share={0.45} />
          </div>
          <div>
            <span>{`${t('damage')} ${request.damage?.normal.formula ?? ''}`}</span>
            <Total value={damage.total} share={0.45} />
          </div>
        </div>
      ) : <div aria-hidden="true"><Total value={total} /></div>}
      {followUp && (
        <button type="button" className="dice-follow-up" onClick={onFollowUp}>
          <DieIcon />
          {followUpLabel(roll)}
        </button>
      )}
    </div>
  );
}
