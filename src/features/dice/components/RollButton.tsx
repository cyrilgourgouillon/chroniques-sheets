import { t } from '@/shared/i18n';
import {
  useEffect, useId, useRef, useState,
} from 'react';
import DieIcon from './DieIcon';
import { ROLL_MODES } from '../model/diceTypes';
import { useDice } from '../context/DiceContext';

/**
 * A mouse click rolls once. Touch and right-click open per-roll mode choices.
 */
export default function RollButton({ label, bonus, children }: {
  label: string; bonus: number; children?: React.ReactNode;
}) {
  const { roll } = useDice();
  const [menu, setMenu] = useState(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!menu) return undefined;

    const closeOutside = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenu(null);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setMenu(null);
        buttonRef.current?.focus();
      }
    };
    const focusFirstOption = window.requestAnimationFrame(() => {
      menuRef.current?.querySelector('button')?.focus();
    });

    window.addEventListener('pointerdown', closeOutside);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      window.cancelAnimationFrame(focusFirstOption);
      window.removeEventListener('pointerdown', closeOutside);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [menu]);

  const openModeMenu = (bounds: DOMRect, x = bounds.left, y = bounds.bottom) => {
    setMenu({
      left: Math.max(8, Math.min(x, window.innerWidth - 190)),
      top: Math.max(8, Math.min(y, window.innerHeight - 140)),
    });
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={children ? 'roll-text-button' : 'roll-button'}
        title={t('rollModeInstruction', { label })}
        aria-label={t('rollOrChooseMode', { label })}
        aria-haspopup="menu"
        aria-expanded={Boolean(menu)}
        aria-controls={menuId}
        onClick={(event) => {
          if (window.matchMedia('(pointer: coarse)').matches) {
            openModeMenu(event.currentTarget.getBoundingClientRect());
          } else {
            roll(label, bonus, 'normal');
          }
        }}
        onContextMenu={(event) => {
          event.preventDefault();
          openModeMenu(event.currentTarget.getBoundingClientRect(), event.clientX, event.clientY);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            openModeMenu(event.currentTarget.getBoundingClientRect());
          }
        }}
      >
        {children ?? <DieIcon />}
      </button>
      {menu && (
        <div
          ref={menuRef}
          id={menuId}
          className="roll-mode-menu"
          role="menu"
          tabIndex={-1}
          aria-label={t('chooseRollMode', { label })}
          style={{ left: menu.left, top: menu.top }}
          onBlur={(event) => {
            if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
              setMenu(null);
            }
          }}
          onKeyDown={(event) => {
            const options = menuRef.current
              ? Array.from(menuRef.current.querySelectorAll<HTMLButtonElement>('button'))
              : [];
            const currentIndex = options.findIndex((option) => option === document.activeElement);
            let nextIndex = null;
            if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % options.length;
            if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + options.length) % options.length;
            if (event.key === 'Home') nextIndex = 0;
            if (event.key === 'End') nextIndex = options.length - 1;
            if (nextIndex !== null) {
              event.preventDefault();
              options[nextIndex]?.focus();
            }
          }}
        >
          {ROLL_MODES.map(({ value, labelKey }) => {
            const modeLabel = t(labelKey);
            return (
              <button
                key={value}
                type="button"
                className="roll-mode-option"
                data-mode={value}
                role="menuitem"
                onClick={() => {
                  roll(label, bonus, value);
                  setMenu(null);
                }}
              >
                {modeLabel}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
