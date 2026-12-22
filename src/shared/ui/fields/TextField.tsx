import type { ComponentPropsWithoutRef } from 'react';
import { useSheetField } from '@/shared/sheet/SheetContext';

export type TextFieldProps = { 'name': string } & Omit<ComponentPropsWithoutRef<'input'>, 'name'>;

export default function TextField({ name, className = 'ef', ...props }: TextFieldProps) {
  const [value, setValue] = useSheetField(name);
  return (
    <input
      className={className}
      data-field={name}
      value={value}
      onChange={(event) => setValue(event.target.value)}
      {...props}
    />
  );
}
