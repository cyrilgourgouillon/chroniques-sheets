import { t, type TranslationKey } from '@/shared/i18n';
import {
  useEffect, useId, useRef, useState, type ReactNode,
} from 'react';
import { ROLL_MODES } from '../model/diceTypes';
import { useNextRoll } from '../context/NextRollContext';

interface RollModeButtonProps<Mode extends string> {
  /** What is rolled, as the title of the result says it. */
  label: string;
  /** What screen readers announce, with the bonus or the dice. */
  buttonLabel: string;
  modes: readonly { value: Mode; labelKey: TranslationKey }[];
  onRoll: (mode: Mode) => void;
  className: string;
  /** The die that gives the button its shape and colour. */
  sides?: number;
  quiet?: boolean;
  disabled?: boolean;
  children: ReactNode;
}

/**
 * A click or a tap rolls. A d20 takes the mode chosen beforehand, then goes back to normal.
 * The other modes are a right click away, and one tap away where nothing was chosen beforehand.
 */
export default function RollModeButton<Mode extends string>({
  label, modes, onRoll, buttonLabel, className, sides, quiet = false, disabled = false, children,
}: RollModeButtonProps<Mode>) {
  const [menu, setMenu] = useState<{ left: number; 'top': number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const nextRoll = useNextRoll();
  const waiting = (modes as readonly unknown[]) === ROLL_MODES ? nextRoll : null;
  const chosen = modes.find(({ value }) => value === waiting?.mode);
  const rollIn = (mode: Mode) => {
    onRoll(mode);
    waiting?.setMode('normal');
  };

  useEffect(() => {
    if (!menu) return undefined;

    const closeOutside = ({ target }: PointerEvent) => {
      if (!(target instanceof Node) || !menuRef.current?.contains(target)) setMenu(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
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
        className={className}
        data-sides={sides}
        data-quiet={quiet || undefined}
        title={disabled ? undefined : t('rollModeInstruction', { label })}
        aria-label={buttonLabel}
        aria-haspopup={disabled ? undefined : 'menu'}
        aria-expanded={disabled ? undefined : Boolean(menu)}
        aria-controls={menu ? menuId : undefined}
        disabled={disabled}
        onClick={(event) => {
          const { nativeEvent } = event;
          if (chosen) {
            rollIn(chosen.value);
            return;
          }
          const touchInput = 'pointerType' in nativeEvent && ['touch', 'pen'].includes(String(nativeEvent.pointerType));
          if (touchInput || window.matchMedia('(pointer: coarse)').matches) {
            openModeMenu(event.currentTarget.getBoundingClientRect());
          } else {
            rollIn(modes[0].value);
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
        {children}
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
            let nextIndex: number | null = null;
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
          {modes.map(({ value, labelKey }) => (
            <button
              key={value}
              type="button"
              className="roll-mode-option"
              data-mode={value}
              role="menuitem"
              onClick={() => {
                rollIn(value);
                setMenu(null);
                buttonRef.current?.focus();
              }}
            >
              {t(labelKey)}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
