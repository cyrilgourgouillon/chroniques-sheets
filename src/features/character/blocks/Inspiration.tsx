import { useState } from 'react';
import { hasInspiration, withInspiration } from '@/features/character/model';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { LIT_FACETS, STAR } from '@/shared/ui/common/logoShapes';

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
