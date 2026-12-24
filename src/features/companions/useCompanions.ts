import { useMemo } from 'react';
import { readCompanions } from '@/shared/sheet/companions';
import { useSheet } from '@/shared/sheet/SheetContext';

/** The friends of the character. The same ones as long as none of them changes: their portraits are not drawn again. */
export function useCompanions() {
  const companions = readCompanions(useSheet().data);
  const key = JSON.stringify(companions);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- what they are, not when they were read
  return useMemo(() => companions, [key]);
}
