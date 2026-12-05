import type { ReactNode } from 'react';
import { DiceProvider } from '@/features/dice';
import SheetProvider from '@/shared/sheet/SheetProvider';
import type { SheetContextValue } from '@/shared/sheet/SheetContext';

interface AppProvidersProps {
  sheet: SheetContextValue;
  children: ReactNode;
}

export default function AppProviders({ sheet, children }: AppProvidersProps) {
  return (
    <SheetProvider {...sheet}>
      <DiceProvider>{children}</DiceProvider>
    </SheetProvider>
  );
}
