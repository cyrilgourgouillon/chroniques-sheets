import RemoveRowButton from '../fields/RemoveRowButton';
import RowGrip from './RowGrip';

interface ListItemProps {
  /** Its place in the list, for the grip that moves it. */
  row: number;
  children: React.ReactNode;
  contentClassName?: string;
  className?: string;
  bottomRight?: React.ReactNode;
  remove?: {
    label: string;
    requiresConfirmation?: boolean;
    onClick: () => void;
  };
}

export default function ListItem({
  row,
  children,
  contentClassName = 'capacite-content',
  className,
  bottomRight,
  remove,
}: ListItemProps) {
  const itemClassName = [
    className,
    bottomRight ? 'has-bottom-right-control' : undefined,
  ].filter(Boolean).join(' ');

  return (
    <li className={itemClassName || undefined} data-sortable-row>
      <RowGrip row={row} />
      <div className={contentClassName}>{children}</div>
      {bottomRight}
      {remove && (
        <RemoveRowButton
          label={remove.label}
          confirm={remove.requiresConfirmation}
          onClick={remove.onClick}
        />
      )}
    </li>
  );
}
