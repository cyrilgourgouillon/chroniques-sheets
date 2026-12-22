import Icon from '@/shared/ui/common/Icon';
import { COLUMN_SIDES, type PageColumns } from './model/pageColumns';

/** The page as it is arranged now, too small to read but enough to recognise. */
export default function LayoutThumbnail({ columns }: { columns: PageColumns }) {
  return (
    <span className="layout-thumbnail" aria-hidden="true">
      {COLUMN_SIDES.map((side) => (
        <span key={side}>{columns[side].map((id) => <span key={id}><Icon name={id} /></span>)}</span>
      ))}
    </span>
  );
}
