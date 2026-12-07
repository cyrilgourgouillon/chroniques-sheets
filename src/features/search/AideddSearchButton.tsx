import { t } from '@/shared/i18n';
import { useSheetField } from '../../shared/sheet/SheetContext';

interface AideddSearchButtonProps {
  fieldName: string;
}

export default function AideddSearchButton({ fieldName }: AideddSearchButtonProps) {
  const [value] = useSheetField(fieldName);
  const query = value.trim();
  const search = new URLSearchParams({ q: query });

  return (
    <a
      className="sheet-button aidedd-search-button"
      href={query ? `https://www.aidedd.org/search/?${search.toString()}` : undefined}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t(`Rechercher « ${query || 'ce nom'} » sur AideDD`)}
      aria-disabled={!query}
      title={query ? `Rechercher « ${query} » sur AideDD` : 'Saisissez un nom pour chercher sur AideDD'}
    >
      <span aria-hidden="true">{t('?')}</span>
    </a>
  );
}
