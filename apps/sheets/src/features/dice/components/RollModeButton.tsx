import { t, type TranslationKey } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import {
  useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode,
} from 'react';
import { DieShape } from '@chroniques/dice-react';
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

/** Where the menu opens: under the pointer, or around the finger, which then lies on the normal roll. */
interface Place { x: number; y: number; byFinger: boolean }

const PLAIN = 'normal';
/** How far from the edges of the screen the menu stays, in pixels. */
const MARGIN = 8;
const within = (place: number, size: number, room: number) => Math.max(MARGIN, Math.min(place, room - size - MARGIN));

/** Half of a die: the menu starts there, where it does not fit around the finger. */
const CLEAR = 26;
/** Pushed back from an edge, the menu would slip another mode under the finger. It goes above it, or below, instead. */
const aroundFinger = (finger: number, down: number, height: number, room: number) => {
  const wanted = finger - down;
  if (wanted + height > room - MARGIN) return finger - CLEAR - height;
  return wanted < MARGIN ? finger + CLEAR : wanted;
};

/** A finger cannot right-click. The screen tells, not the click: Safari passes every one of them off as one of a mouse. */
const isTouchScreen = () => window.matchMedia('(pointer: coarse)').matches;

/**
 * A click rolls, and the other modes are a right click away. A finger is asked which one it wants: a second
 * tap at the same place rolls normally. A d20 whose mode was chosen beforehand asks nothing, then goes back to normal.
 * A setting spares the d20s the question: their mode is chosen beforehand, or added under the result. Critical damage has no other way in.
 */
export default function RollModeButton<Mode extends string>({
  label, modes, onRoll, buttonLabel, className, sides, quiet = false, disabled = false, children,
}: RollModeButtonProps<Mode>) {
  const [menu, setMenu] = useState<Place | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const nextRoll = useNextRoll();
  const { askRollMode } = usePreferences();
  const waiting = (modes as readonly unknown[]) === ROLL_MODES ? nextRoll : null;
  const [plain] = modes.filter(({ value }) => value === PLAIN);
  const chosen = modes.find(({ value }) => value !== PLAIN && value === waiting?.mode);
  const asks = !chosen && (askRollMode || !waiting);
  const rollIn = (mode: Mode) => {
    onRoll(mode);
    waiting?.setMode('normal');
  };

  const plainOption = () => menuRef.current?.querySelector<HTMLButtonElement>(`[data-mode='${PLAIN}']`);

  useLayoutEffect(() => {
    const box = menuRef.current;
    if (!menu || !box) return;
    // Above everything: in the band, the sheet would cover what goes past its edge.
    box.showPopover?.();
    const { offsetWidth: width, offsetHeight: height } = box;
    const option = plainOption();
    const place = menu.byFinger && option ? {
      left: menu.x - width / 2,
      top: aroundFinger(menu.y, option.offsetTop + option.offsetHeight / 2, height, window.innerHeight),
    } : { left: menu.x, top: menu.y };
    const left = within(place.left, width, window.innerWidth);
    const top = within(place.top, height, window.innerHeight);
    // It grows out of what was pressed.
    Object.assign(box.style, { left: `${left}px`, top: `${top}px`, transformOrigin: `${menu.x - left}px ${menu.y - top}px` });
  }, [menu]);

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
      plainOption()?.focus();
    });

    window.addEventListener('pointerdown', closeOutside);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      window.cancelAnimationFrame(focusFirstOption);
      window.removeEventListener('pointerdown', closeOutside);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [menu]);

  const openUnder = ({ left, bottom }: DOMRect) => setMenu({ x: left, y: bottom, byFinger: false });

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
          if (!asks || !isTouchScreen()) {
            rollIn((chosen ?? plain).value);
            return;
          }
          // A screen reader taps nowhere in particular.
          const { clientX, clientY, currentTarget } = event;
          const {
            left, top, width, height,
          } = currentTarget.getBoundingClientRect();
          setMenu({ x: clientX || left + width / 2, y: clientY || top + height / 2, byFinger: true });
        }}
        onContextMenu={(event) => {
          event.preventDefault();
          setMenu({ x: event.clientX, y: event.clientY, byFinger: isTouchScreen() });
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            openUnder(event.currentTarget.getBoundingClientRect());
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
          popover="manual"
          role="menu"
          tabIndex={-1}
          aria-label={t('chooseRollMode', { label })}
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
          {/* It may well hide what was pressed. */}
          <span className="roll-mode-title" aria-hidden="true">{label}</span>
          {modes.map(({ value, labelKey }) => (
            <button
              key={value}
              type="button"
              className="roll-mode-option"
              data-mode={value}
              data-sides={sides}
              role="menuitem"
              onClick={() => {
                rollIn(value);
                setMenu(null);
                buttonRef.current?.focus();
              }}
            >
              {/* Two dice, unless it is a normal roll: the one that counts is in colour. */}
              <span className="mode-dice" aria-hidden="true">
                {value !== PLAIN && <DieShape sides={sides ?? 20} facets />}
                <DieShape sides={sides ?? 20} facets />
              </span>
              {t(labelKey)}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
