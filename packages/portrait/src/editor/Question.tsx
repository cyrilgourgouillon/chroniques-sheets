import {
  useId, useLayoutEffect, useRef, type ReactNode,
} from 'react';
import { LineIcon } from '@chroniques/ui/controls';
import { scrollerOf } from './scrollerOf';

const CHEVRON = ['m7 10 5 5 5-5'];

interface QuestionProps {
  title: string;
  /** What was answered, in sight while the question is closed. */
  answer: string;
  color?: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}

/** One question that opens on its answers. Another one closes meanwhile: the title that was touched stays under the finger. */
export function Question({
  title, answer, color, isOpen, onToggle, children,
}: QuestionProps) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const touchedAt = useRef<number | null>(null);
  useLayoutEffect(() => {
    const { current } = button;
    if (!current || touchedAt.current === null) return;
    const moved = current.getBoundingClientRect().top - touchedAt.current;
    touchedAt.current = null;
    const scroller = moved ? scrollerOf(current) : null;
    if (scroller) scroller.scrollTop += moved;
  }, [isOpen]);
  return (
    <section className="ask question" data-open={isOpen || undefined}>
      <h3>
        <button
          ref={button}
          type="button"
          aria-expanded={isOpen}
          aria-controls={id}
          onClick={() => {
            touchedAt.current = button.current?.getBoundingClientRect().top ?? null;
            onToggle();
          }}
        >
          <span>{title}</span>
          <small>
            {color && <i style={{ background: color }} />}
            {answer}
          </small>
          <LineIcon paths={CHEVRON} />
        </button>
      </h3>
      {isOpen && <div id={id} className="question-answers">{children}</div>}
    </section>
  );
}
