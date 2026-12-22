import Icon from '@/shared/ui/common/Icon';
import { TILE_GROUPS, type TileLayout } from '@/shared/sheet/tileLayout';

/** The page as it is arranged now, too small to read but enough to recognise. */
export default function LayoutThumbnail({ layout }: { layout: TileLayout }) {
  return (
    <span className="layout-thumbnail" aria-hidden="true">
      {TILE_GROUPS.map((group) => (
        <span key={group} data-zone={group}>{layout[group].map((id) => <span key={id}><Icon name={id} /></span>)}</span>
      ))}
    </span>
  );
}
