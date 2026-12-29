import { t } from '@/shared/i18n';
import { range } from '@/shared/utils/range';

/** Beyond this, counting beads takes longer than reading a number. */
const MOST_BEADS = 8;

interface BeadsProps {
  total: number;
  spent: number;
  label: string;
  onSpend: () => void;
  onRestore: () => void;
  tone?: 'good' | 'bad';
}

/** A supply: a full bead is available, an empty one is spent. */
export default function Beads({
  total, spent, label, onSpend, onRestore, tone,
}: BeadsProps) {
  const left = total - spent;
  const spendLabel = t('spendNamed', { name: label });
  const restoreLabel = t('restoreNamed', { name: label });
  if (total > MOST_BEADS) {
    return (
      <span className="beads beads--count" role="group" aria-label={label}>
        <button type="button" className="step" aria-label={spendLabel} disabled={!left} onClick={onSpend}>−</button>
        <b>{`${left} / ${total}`}</b>
        <button type="button" className="step" aria-label={restoreLabel} disabled={!spent} onClick={onRestore}>+</button>
      </span>
    );
  }
  return (
    <span className="beads" role="group" aria-label={t('supplyLeft', { name: label, left, total })} data-tone={tone}>
      {range(total).map((index) => {
        const available = index < left;
        return (
          <button
            key={index}
            type="button"
            className="bead reach"
            data-full={available || undefined}
            aria-label={available ? spendLabel : restoreLabel}
            title={t(available ? 'spend' : 'giveBack')}
            onClick={available ? onSpend : onRestore}
          />
        );
      })}
    </span>
  );
}
