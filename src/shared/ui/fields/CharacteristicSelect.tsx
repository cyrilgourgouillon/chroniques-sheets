import type { ComponentPropsWithoutRef } from 'react';
import { t } from '@/shared/i18n';
import { useSheetField } from '../../sheet/SheetContext';
import { ABILITIES } from '../../sheet/abilities';

const CHARACTERISTIC_OPTIONS = ABILITIES.map(({ key, labelKey }) => ({ value: key, labelKey }));

export default function CharacteristicSelect({
  name, includeNone = false, fallback = '', className = 'ef', ...props
}: { name: string; includeNone?: boolean; fallback?: string } & Omit<ComponentPropsWithoutRef<'select'>, 'name'>) {
  const [value, setValue] = useSheetField(name);
  const options = includeNone
    ? [{ value: '', labelKey: 'none' as const }, ...CHARACTERISTIC_OPTIONS]
    : CHARACTERISTIC_OPTIONS;
  const selectedValue = value || fallback;

  return (
    <select
      {...props}
      name={name}
      className={`${className} characteristic-select`}
      value={selectedValue}
      data-ability={CHARACTERISTIC_OPTIONS.some(({ value: ability }) => ability === selectedValue)
        ? selectedValue
        : undefined}
      onChange={(event) => setValue(event.target.value)}
    >
      {options.map((option) => (
        <option
          key={option.value}
          value={option.value}
          data-ability={option.value || undefined}
        >
          {t(option.labelKey)}
        </option>
      ))}
    </select>
  );
}
