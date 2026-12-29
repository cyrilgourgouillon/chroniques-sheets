import { useId } from 'react';

interface SegmentsProps<Value extends string> {
  label: string;
  /** What it does, or why it does nothing for now. */
  hint?: string;
  value: Value;
  options: readonly { value: Value; label: string }[];
  onPick: (value: Value) => void;
  disabled?: boolean;
  /** Laid on a dark strip, and not on parchment. */
  onBand?: boolean;
}

/** One choice out of a few that everybody knows, side by side. For longer answers, see `Choice`. */
export function Segments<Value extends string>({
  label, hint, value, options, onPick, disabled = false, onBand = false,
}: SegmentsProps<Value>) {
  const group = useId();
  return (
    <div className="segments" role="radiogroup" aria-label={label} title={hint} data-on-band={onBand || undefined} data-idle={disabled || undefined}>
      {options.map((option) => (
        <label key={option.value}>
          <input type="radio" name={group} value={option.value} checked={value === option.value} disabled={disabled} onChange={() => onPick(option.value)} />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
}
