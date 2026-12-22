import { useState } from 'react';
import { hasInspiration, withInspiration } from '@/features/character/model';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';

/** A star of eight points, cut like the dice: one side of each point catches the light. */
const STAR = 'M24 1L27.6 15.3L35.7 12.3L32.7 20.4L47 24L32.7 27.6L35.7 35.7L27.6 32.7L24 47L20.4 32.7L12.3 35.7L15.3 27.6L1 24L15.3 20.4L12.3 12.3L20.4 15.3Z';
const LIT_FACETS = 'M24 24L20.4 15.3L24 1ZM24 24L27.6 15.3L35.7 12.3ZM24 24L32.7 20.4L47 24ZM24 24L32.7 27.6L35.7 35.7ZM24 24L27.6 32.7L24 47ZM24 24L20.4 32.7L12.3 35.7ZM24 24L15.3 27.6L1 24ZM24 24L15.3 20.4L12.3 12.3Z';

/** Empty until it is given, it lights up in gold. The search and the keyboard light it too. */
export default function Inspiration() {
  const { data, apply } = useSheet();
  const inspired = hasInspiration(data);
  const [shown, setShown] = useState(inspired);
  // It only bursts when it is won in front of the player, not each time the page opens.
  const [justGained, setJustGained] = useState(false);
  if (shown !== inspired) {
    setShown(inspired);
    setJustGained(inspired);
  }
  return (
    <button
      type="button"
      className="spark"
      data-full={inspired || undefined}
      data-gained={justGained || undefined}
      aria-pressed={inspired}
      aria-label={t('inspiration')}
      title={t(inspired ? 'paletteSpendInspiration' : 'paletteGainInspiration')}
      onClick={() => apply((current) => withInspiration(current, !hasInspiration(current)))}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <path d={STAR} />
        <path className="spark-lit" d={LIT_FACETS} />
      </svg>
    </button>
  );
}
