import SortableList from '@/shared/ui/lists/SortableList';
import { t } from '@/shared/i18n';
import { filledRows, ROW_LISTS, type RowListKey } from '@/shared/sheet/rowLists';
import { useSheet } from '@/shared/sheet/SheetContext';

/** The names of a list, to be put in order. */
export default function OrderPanel({ list }: { list: RowListKey }) {
  const { data } = useSheet();
  return (
    <>
      <p className="hint">{t('orderHelp')}</p>
      <SortableList list={ROW_LISTS[list].list} rows={filledRows(data, list)} />
    </>
  );
}
