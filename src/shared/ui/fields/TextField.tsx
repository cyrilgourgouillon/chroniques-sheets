import { useSheetField } from '@/shared/sheet/SheetContext';

export default function TextField({ name, className = 'ef', ...props }) {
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
