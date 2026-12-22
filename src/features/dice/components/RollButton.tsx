import { t, type TranslationKey } from '@/shared/i18n';
import {
  useEffect, useId, useRef, useState,
} from 'react';
import DieIcon from './DieIcon';
import { ROLL_MODES } from '../model/diceTypes';
import { useDice } from '../context/DiceContext';
import { useNextRoll } from '../context/NextRollContext';

type RollModeButtonProps<Mode extends string> = {
  label: string;
  modes: readonly { value: Mode; labelKey: TranslationKey }[];
  onRoll: (mode: Mode) => void;
  buttonLabel?: string;
  className?: string;
  disabled?: boolean;
  children?: React.ReactNode;
};

/**
 * A mouse click rolls once, in the first mode. Touch and right-click open per-roll mode choices.
 * Where the mode of the next d20 is chosen beforehand, a click or a tap rolls at once in that mode.
 */
export function RollModeButton<Mode extends string>({
  label, modes, onRoll, buttonLabel, className, disabled = false, children,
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

  let title = t('rollModeInstruction', { label });
  if (disabled) title = buttonLabel ?? '';
  else if (chosen) title = t('rollWithMode', { label, mode: t(chosen.labelKey) });

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={className ?? (children ? 'roll-text-button' : 'roll-button')}
        title={title}
        aria-label={buttonLabel ?? t('rollOrChooseMode', { label })}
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
          {modes.map(({ value, labelKey }) => {
            const modeLabel = t(labelKey);
            return (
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
                {modeLabel}
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function RollButton({
  label, bonus, className, children,
}: {
  label: string; bonus: number; className?: string; children?: React.ReactNode;
}) {
  const { rollCheck } = useDice();
  return (
    <RollModeButton label={label} className={className} modes={ROLL_MODES} onRoll={(mode) => rollCheck(label, bonus, mode)}>
      {children}
    </RollModeButton>
  );
}
