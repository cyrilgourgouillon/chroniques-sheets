import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { Switch } from '../fields';

/** In sight, or folded at the end of its block. The format calls this the combat summary. */
export default function KeepAtHand({ field, fallback = true, hint = t('keepAtHandHint') }: { field: string; fallback?: boolean; hint?: string }) {
  const { data, update } = useSheet();
  const value = data[field];
  return <Switch label={t('keepAtHand')} hint={hint} checked={value === undefined ? fallback : value === 'true'} onChange={(checked) => update(field, String(checked))} />;
}
