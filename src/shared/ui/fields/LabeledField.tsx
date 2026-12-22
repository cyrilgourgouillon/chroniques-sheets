import type { ReactNode } from 'react';
import TextField, { type TextFieldProps } from './TextField';

/** A caption above a text field — the recurring layout across every panel. */
export default function LabeledField({
  label, name, centered = false, ...props
}: { label: ReactNode; centered?: boolean } & TextFieldProps) {
  return (
    <div>
      <div className={centered ? 'meta-label center' : 'meta-label'}>{label}</div>
      <TextField name={name} {...props} />
    </div>
  );
}
