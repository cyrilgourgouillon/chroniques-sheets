import type { ComponentPropsWithoutRef } from 'react';
import { useSheetField } from '@/shared/sheet/SheetContext';
import { t, type TranslationKey } from '@/shared/i18n';

type SelectFieldProps = {
  'name': string;
  options: readonly { value: string; labelKey: TranslationKey }[];
  fallback?: string;
} & Omit<ComponentPropsWithoutRef<'select'>, 'name'>;

/** `fallback` is the option to show while the field is untouched. */
export default function SelectField({
  name, options, className = 'ef', fallback = '', ...props
}: SelectFieldProps) {
  const [value, setValue] = useSheetField(name);
  return (
    <select
      className={className}
      value={value || fallback}
      onChange={(event) => setValue(event.target.value)}
      {...props}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {t(option.labelKey)}
        </option>
      ))}
    </select>
  );
}
