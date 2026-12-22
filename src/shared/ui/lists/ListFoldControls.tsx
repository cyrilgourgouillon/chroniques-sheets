import { t } from '@/shared/i18n';

interface ListFoldControlsProps {
  foldedCount: number;
  rowCount: number;
  foldAll: () => void;
  unfoldAll: () => void;
}

export default function ListFoldControls({
  foldedCount, rowCount, foldAll, unfoldAll,
}: ListFoldControlsProps) {
  return (
    <div className="list-fold-controls" role="group" aria-label={t('listActions')}>
      <button type="button" className="sheet-button" disabled={foldedCount === rowCount} onClick={foldAll}>{t('collapseAll')}</button>
      <button type="button" className="sheet-button" disabled={foldedCount === 0} onClick={unfoldAll}>{t('expandAll')}</button>
    </div>
  );
}
