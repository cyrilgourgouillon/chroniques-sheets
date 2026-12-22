import { useState, type ReactNode } from 'react';
import { t } from '@/shared/i18n';
import { useSheetField, useSheetFlag } from '@/shared/sheet/SheetContext';
import {
  Choice, Section, Switch, type Option,
} from '@/shared/ui/fields/Fields';

export {
  Choice, Section, Switch, type Option,
};

const OTHER = 'other';

/** The usual answers in one click, and anything else from the keyboard. */
export function PickOrType({
  label, value, options, onPick, placeholder,
}: { label: string; value: string; options: readonly Option[]; onPick: (value: string) => void; placeholder: string }) {
  const known = options.some((option) => option.value === value);
  const [typing, setTyping] = useState(Boolean(value) && !known);
  return (
    <>
      <Choice
        label={label}
        value={typing ? OTHER : value}
        options={[...options, { value: OTHER, label: t('otherChoice') }]}
        onPick={(next) => {
          setTyping(next === OTHER);
          if (next !== OTHER) onPick(next);
        }}
      />
      {typing && <input className="typed" value={value} aria-label={label} placeholder={placeholder} spellCheck={false} onChange={(event) => onPick(event.target.value)} />}
    </>
  );
}

function Toggle({ field, label }: { field: string; label: string }) {
  const [checked, setChecked] = useSheetFlag(field);
  return (
    <label>
      <input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

/** Labels to light up or put out. */
export function Toggles({ items }: { items: readonly { field: string; label: string }[] }) {
  return <div className="choice">{items.map((item) => <Toggle key={item.field} {...item} />)}</div>;
}

export function FlagSwitch({ field, label, hint }: { field: string; label: string; hint?: string }) {
  const [checked, setChecked] = useSheetFlag(field);
  return <Switch label={label} hint={hint} checked={checked} onChange={setChecked} />;
}

interface StepperProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
  placeholder?: string;
}

/** A number: − and + for the next one, the keyboard for any other. */
export function Stepper({
  label, value, onChange, min = 0, max = Infinity, placeholder = '0',
}: StepperProps) {
  const current = Number.parseInt((value || placeholder).replace('−', '-'), 10) || 0;
  const step = (by: number) => onChange(String(Math.max(min, Math.min(max, current + by))));
  return (
    <span className="stepper">
      <button type="button" aria-label={t('oneLess', { name: label })} disabled={current <= min} onClick={() => step(-1)}>−</button>
      <input value={value} placeholder={placeholder} aria-label={label} inputMode="numeric" autoComplete="off" onFocus={(event) => event.target.select()} onChange={(event) => onChange(event.target.value)} />
      <button type="button" aria-label={t('oneMore', { name: label })} disabled={current >= max} onClick={() => step(1)}>+</button>
    </span>
  );
}

/** A setting on one line: its name on the left, its value on the right. */
export function Line({ label, mark, children }: { label: string; mark?: ReactNode; children: ReactNode }) {
  return (
    <div className="line">
      <span className="line-label">
        {mark}
        {label}
      </span>
      {children}
    </div>
  );
}

export function TextLine({ label, field, placeholder }: { label: string; field: string; placeholder?: string }) {
  const [value, write] = useSheetField(field);
  return <Line label={label}><input className="plain" value={value} aria-label={label} placeholder={placeholder} onChange={(event) => write(event.target.value)} /></Line>;
}

export function NumberLine({
  label, field, mark, min, max, placeholder,
}: { label: string; field: string; mark?: ReactNode; min?: number; max?: number; placeholder?: string }) {
  const [value, write] = useSheetField(field);
  return <Line label={label} mark={mark}><Stepper label={label} value={value} min={min} max={max} placeholder={placeholder} onChange={write} /></Line>;
}

/** A value the sheet works out. It only becomes a field for those who want another one. */
export function AutoLine({ label, field, computed }: { label: string; field: string; computed: string }) {
  const [value, write] = useSheetField(field);
  const [forced, setForced] = useState(Boolean(value.trim()));
  return (
    <Line label={label}>
      <span className="auto">
        {forced ? (
          <>
            <Stepper label={label} value={value} min={-99} placeholder={computed} onChange={write} />
            <button
              type="button"
              className="quiet"
              aria-label={t('backToComputed', { name: label })}
              onClick={() => {
                write('');
                setForced(false);
              }}
            >
              {t('automatic')}
            </button>
          </>
        ) : (
          <>
            <b>{computed}</b>
            <button
              type="button"
              className="quiet"
              aria-label={t('replaceComputed', { name: label })}
              onClick={() => {
                write(computed.replace('−', '-').replace('+', ''));
                setForced(true);
              }}
            >
              {t('replaceValue')}
            </button>
          </>
        )}
      </span>
    </Line>
  );
}

/** A short list of answers. Only the one to change is opened, one at a time. */
export function Folds({ children }: { children: ReactNode }) {
  return <div className="folds">{children}</div>;
}

export function Fold({
  title, summary, start = false, children,
}: { title: string; summary: string; start?: boolean; children: ReactNode }) {
  // The browser keeps track of it afterwards: `name` closes the others.
  const [first] = useState(start);
  return (
    <details className="fold" name="edit-panel" open={first || undefined}>
      <summary>
        <b>{title}</b>
        <span>{summary}</span>
      </summary>
      <div>{children}</div>
    </details>
  );
}

/** Text written as on a page, without a box inside the box. */
export function Write({
  label, field, placeholder, tall = false,
}: { label: string; field: string; placeholder?: string; tall?: boolean }) {
  const [value, write] = useSheetField(field, { textArea: true });
  return (
    <label className="write" data-tall={tall || undefined}>
      <span>{label}</span>
      <textarea value={value} placeholder={placeholder} rows={tall ? 14 : 2} onChange={(event) => write(event.target.value)} />
    </label>
  );
}
