import Icon from '@/shared/ui/common/Icon';
import ShortcutKeys from '@/shared/ui/common/ShortcutKeys';
import type { PaletteAction, PaletteEntry } from './model';

interface PaletteRowProps {
  entry: PaletteEntry;
  /** The chosen action of this row, or null when another row is chosen. */
  activeCell: number | null;
  cellId: (cell: number) => string;
  onChoose: (cell: number) => void;
  onRun: (action: PaletteAction) => void;
}

/** The input keeps the focus: the caret never leaves what is being typed. */
const keepFocus = (event: React.MouseEvent) => event.preventDefault();

/** One result: its first action fills the row, the others follow while the row is chosen. */
export default function PaletteRow({
  entry, activeCell, cellId, onChoose, onRun,
}: PaletteRowProps) {
  const [first, ...others] = entry.actions;
  return (
    <div role="row" className="palette-row" aria-selected={activeCell !== null} onPointerMove={() => { if (activeCell === null) onChoose(0); }}>
      <button
        type="button"
        role="gridcell"
        id={cellId(0)}
        tabIndex={-1}
        className="palette-main"
        data-chosen={activeCell === 0 || undefined}
        aria-disabled={first.disabled || undefined}
        onMouseDown={keepFocus}
        onClick={() => onRun(first)}
      >
        <span className="palette-icon"><Icon name={entry.icon} /></span>
        <span className="palette-text">
          <strong>{entry.title}</strong>
          <small>{[entry.kind, entry.detail].filter(Boolean).join(' · ')}</small>
        </span>
        {entry.shortcut && <ShortcutKeys keys={entry.shortcut} />}
        <span className="palette-action">
          {first.label}
          {first.value && (
            <>
              {' '}
              <b>{first.value}</b>
            </>
          )}
        </span>
      </button>
      {others.length > 0 && (
        <div className="palette-others" role="presentation">
          {others.map((action, index) => (
            <button
              key={action.id}
              type="button"
              role="gridcell"
              id={cellId(index + 1)}
              tabIndex={-1}
              className="palette-other"
              data-chosen={activeCell === index + 1 || undefined}
              aria-disabled={action.disabled || undefined}
              onMouseDown={keepFocus}
              onClick={() => onRun(action)}
            >
              {action.label}
              {action.value && (
                <>
                  {' '}
                  <b>{action.value}</b>
                </>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
