import {
  useEffect, useRef, useState, type KeyboardEvent,
} from 'react';
import { t, type TranslationKey } from '@/shared/i18n';
import Icon from '@/shared/ui/common/Icon';
import { useSortable, type RowMove } from './SortableContext';

const KEYS: Record<string, RowMove | undefined> = {
  ArrowUp: 'up', ArrowDown: 'down', Home: 'first', End: 'last',
};
const MOVES: readonly { move: RowMove; labelKey: TranslationKey }[] = [
  { move: 'first', labelKey: 'moveToTop' },
  { move: 'up', labelKey: 'moveUp' },
  { move: 'down', labelKey: 'moveDown' },
  { move: 'last', labelKey: 'moveToBottom' },
];

/** Dragged to move its row, pressed for the same moves without dragging, and driven by the arrow keys. */
export default function RowGrip({ row }: { row: number }) {
  const {
    rows, titleOf, hold, move,
  } = useSortable();
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLSpanElement>(null);
  const position = rows.indexOf(row);
  const alone = rows.length < 2;

  useEffect(() => {
    if (!open) return undefined;
    wrapper.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();
    const close = ({ target }: PointerEvent) => {
      if (!(target instanceof Node) || !wrapper.current?.contains(target)) setOpen(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open]);

  if (alone) return <span className="row-mark" aria-hidden="true">✦</span>;

  const onGripKey = (event: KeyboardEvent) => {
    const wanted = KEYS[event.key];
    if (!wanted) return;
    event.preventDefault();
    move(row, wanted);
  };
  const onMenuKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      setOpen(false);
      wrapper.current?.querySelector('button')?.focus();
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const items = [...(wrapper.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [])];
    const current = items.findIndex((item) => item === document.activeElement);
    items[(current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
  };
  const label = t('moveRow', { name: titleOf(row) });
  return (
    <span className="row-grip" ref={wrapper}>
      <button
        type="button"
        data-row-grip={row}
        aria-label={label}
        title={t('moveRowHint')}
        aria-haspopup="menu"
        aria-expanded={open}
        onPointerDown={(event) => hold(row, event)}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={onGripKey}
      >
        <Icon name="grip" />
      </button>
      {open && (
        <span className="row-grip-menu" role="menu" aria-label={label} tabIndex={-1} onKeyDown={onMenuKey}>
          {MOVES.map(({ move: to, labelKey }) => {
            const backwards = to === 'first' || to === 'up';
            return (
              <button
                key={to}
                type="button"
                role="menuitem"
                disabled={backwards ? position === 0 : position === rows.length - 1}
                onClick={() => {
                  setOpen(false);
                  move(row, to);
                }}
              >
                {t(labelKey)}
              </button>
            );
          })}
        </span>
      )}
    </span>
  );
}
