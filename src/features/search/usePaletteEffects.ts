import { useCallback } from 'react';
import { useDice } from '@/features/dice';
import { setLanguage } from '@/shared/i18n';
import { updatePreferences } from '@/shared/preferences';
import { useEditing } from '@/shared/sheet/editing';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { NotifyStatus } from '@/shared/types/status';
import type { PaletteEffect, ShellCommand } from './model';

interface PaletteEffectsOptions {
  notify: NotifyStatus;
  onReveal: (selector: string) => void;
  onShellCommand: (command: ShellCommand, value?: string) => void;
}

/** Carries out what an entry of the palette promises. */
export function usePaletteEffects({ notify, onReveal, onShellCommand }: PaletteEffectsOptions) {
  const { apply } = useSheet();
  const { roll } = useDice();
  const { edit, add } = useEditing();

  return useCallback((effect: Exclude<PaletteEffect, { type: 'complete' }>) => {
    switch (effect.type) {
      case 'roll': {
        const {
          request, afterRoll, actionKey, isFinal,
        } = effect;
        roll(request, afterRoll && { isFinal, onReveal: ({ total }) => apply((current) => afterRoll(current, total), actionKey) });
        return;
      }
      case 'change':
        apply(effect.change);
        notify(effect.message, 'success');
        return;
      case 'reveal':
        onReveal(effect.selector);
        return;
      case 'edit':
        edit(effect.target);
        return;
      case 'add':
        add(effect.list, effect.title, effect.quantity);
        return;
      case 'link':
        window.open(effect.href, '_blank', 'noopener,noreferrer');
        return;
      case 'language':
        setLanguage(effect.language);
        return;
      case 'preference':
        updatePreferences(effect.changes);
        notify(effect.message, 'success');
        return;
      default:
        onShellCommand(effect.command, effect.value);
    }
  }, [apply, notify, onReveal, onShellCommand, roll, edit, add]);
}
