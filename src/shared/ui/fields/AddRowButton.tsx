import { t } from '@/shared/i18n';
/** Appends one empty line to a growable list. */
export default function AddRowButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="add-row" onClick={onClick}>
      +
      {' '}
      {label}
    </button>
  );
}
