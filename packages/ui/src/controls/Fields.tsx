import { useId, type ReactNode } from 'react';

/** One question, one answer. */
export function Section({ title, id, children }: { title?: string; /** When something leads straight to it. */ id?: string; children: ReactNode }) {
  return (
    <section className="ask" id={id} tabIndex={id ? -1 : undefined}>
      {title && <h3>{title}</h3>}
      {children}
    </section>
  );
}

export interface Option {
  value: string;
  label: string;
  /** One more word under the label. */
  detail?: string;
  mark?: ReactNode;
  /** Written on it as `data-…`, for an application to give it colours of its own. */
  data?: Readonly<Record<string, string | number>>;
}

/** Picked in one click, instead of opening a list. */
export function Choice({
  label, value, options, onPick, big = false,
}: { label: string; value: string; options: readonly Option[]; onPick: (value: string) => void; big?: boolean }) {
  const group = useId();
  return (
    <div className="choice" role="radiogroup" aria-label={label} data-big={big || undefined}>
      {options.map((option) => (
        <label key={option.value} {...Object.fromEntries(Object.entries(option.data ?? {}).map(([name, told]) => [`data-${name}`, told]))}>
          <input type="radio" name={group} checked={value === option.value} onChange={() => onPick(option.value)} />
          <span>
            {option.mark}
            <b>{option.label}</b>
            {option.detail && <small>{option.detail}</small>}
          </span>
        </label>
      ))}
    </div>
  );
}

export function Switch({
  label, hint, checked, disabled = false, onChange,
}: { label: string; hint?: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="switch">
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <i aria-hidden="true" />
    </label>
  );
}

/** A button that opens a file, and hands over what is written in it. */
export function FileButton({ label, onRead }: { label: string; onRead: (text: string) => void }) {
  return (
    <label className="framed file">
      {label}
      <input
        type="file"
        accept=".json,application/json"
        onChange={async (event) => {
          const { target } = event;
          const [file] = target.files ?? [];
          if (!file) return;
          onRead(await file.text());
          // The same file can be chosen again.
          target.value = '';
        }}
      />
    </label>
  );
}
