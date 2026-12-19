import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { adjustClassFeatureUses, classFeatureUsage } from '@/shared/sheet/model/classFeatureUsage';

export default function ClassFeatureCounter({
  row, title, compact = false,
}: { row: number; title: string; compact?: boolean }) {
  const { data, apply } = useSheet();
  const usage = classFeatureUsage(data, row);
  if (!usage) return null;

  const { remaining, maximum, spent } = usage;
  const spendLabel = t('spendFeatureUse', { title });
  return (
    <div className={`class-feature-counter${compact ? ' class-feature-counter--compact' : ''}`} role="group" aria-label={t('featureUsages', { title })}>
      <span className="class-feature-counter-status">
        {!compact && <span className="class-feature-counter-label">{t('featureRemainingUses')}</span>}
        <span className={`class-feature-count${remaining === 0 ? ' class-feature-depleted' : ''}`} aria-live="polite">
          {t('featureUsageCount', { remaining, maximum })}
        </span>
      </span>
      <div className="class-feature-counter-actions">
        <button
          className="sheet-button class-feature-spend"
          type="button"
          disabled={remaining === 0}
          aria-label={spendLabel}
          title={compact ? spendLabel : undefined}
          onClick={() => apply((current) => adjustClassFeatureUses(current, row, 1))}
        >
          {compact ? '−' : t('useFeature')}
        </button>
        <button
          className="sheet-button"
          type="button"
          disabled={spent === 0}
          aria-label={t('restoreFeatureUse', { title })}
          title={t('restoreFeatureUse', { title })}
          onClick={() => apply((current) => adjustClassFeatureUses(current, row, -1))}
        >
          {compact ? '+' : t('featureRestoreOne')}
        </button>
      </div>
    </div>
  );
}
