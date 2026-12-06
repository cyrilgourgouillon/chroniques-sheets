import { useSheetFlag } from '@/shared/sheet/SheetContext';

export default function Checkbox({ name, ...props }) {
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
