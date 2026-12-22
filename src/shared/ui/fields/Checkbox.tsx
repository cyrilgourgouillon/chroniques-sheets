import type { ComponentPropsWithoutRef } from 'react';
import { useSheetFlag } from '@/shared/sheet/SheetContext';

export default function Checkbox({ name, ...props }: { name: string } & Omit<ComponentPropsWithoutRef<'input'>, 'name'>) {
  const [checked, setChecked] = useSheetFlag(name);
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => setChecked(event.target.checked)}
      {...props}
    />
  );
}
