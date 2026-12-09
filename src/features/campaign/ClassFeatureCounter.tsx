import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { adjustClassFeatureUses, classFeatureUsage } from '@/shared/sheet/model/classFeatureUsage';

export default function ClassFeatureCounter({ row, title }: { row: number; title: string }) {
  const { data, apply } = useSheet();
  const usage = classFeatureUsage(data, row);
  if (!usage) return null;

  const { remaining, maximum, spent } = usage;
  return (
    <div className="class-feature-counter" role="group" aria-label={t('featureUsages', { title })}>
      <span className="class-feature-counter-status">
        <span className="class-feature-counter-label">{t('featureRemainingUses')}</span>
        <span className={`class-feature-count${remaining === 0 ? ' class-feature-depleted' : ''}`} aria-live="polite">
          {t('featureUsageCount', { remaining, maximum })}
        </span>
      </span>
      <div className="class-feature-counter-actions">
        <button
          className="sheet-button class-feature-spend"
          type="button"
          disabled={remaining === 0}
          aria-label={t('spendFeatureUse', { title })}
          onClick={() => apply((current) => adjustClassFeatureUses(current, row, 1))}
        >
          {t('useFeature')}
        </button>
        <button
          className="sheet-button"
          type="button"
          disabled={spent === 0}
          aria-label={t('restoreFeatureUse', { title })}
          title={t('restoreFeatureUse', { title })}
          onClick={() => apply((current) => adjustClassFeatureUses(current, row, -1))}
        >
          {t('featureRestoreOne')}
        </button>
      </div>
    </div>
  );
}
