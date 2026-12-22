import { useCallback, useEffect, useState } from 'react';
import { useDice } from '@/features/dice';
import { setLanguage, t } from '@/shared/i18n';
import { foldField } from '@/shared/sheet/sections';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { NotifyStatus } from '@/shared/types/status';
import { scrollBehavior } from '@/shared/utils/scrollTo';
import {
  appendRowForTarget, LIST_TARGETS, unfolded, type PaletteEffect, type ShellCommand,
} from './model';

/** The sheet may still have to replace the combat summary, or a row to unfold. */
const FRAMES_TO_APPEAR = 60;

interface Target {
  selector: string;
  takeFocus: boolean;
}

/** Scrolls to a part of the sheet as soon as it is there. */
function useReveal() {
  const [target, setTarget] = useState<Target | null>(null);
  useEffect(() => {
    if (!target) return undefined;
    let frame = 0;
    const look = (framesLeft: number) => {
      frame = window.requestAnimationFrame(() => {
        const element = document.querySelector<HTMLElement>(target.selector);
        if (!element) {
          if (framesLeft > 0) look(framesLeft - 1);
          return;
        }
        if (target.takeFocus) element.focus({ preventScroll: true });
        element.scrollIntoView({ behavior: scrollBehavior(), block: target.selector.startsWith('#section-') ? 'start' : 'center' });
        setTarget(null);
      });
    };
    look(FRAMES_TO_APPEAR);
    return () => window.cancelAnimationFrame(frame);
  }, [target]);
  return setTarget;
}

interface PaletteEffectsOptions {
  combatView: boolean;
  visible: ReadonlySet<string>;
  notify: NotifyStatus;
  /** Clears the filters that could hide a row of the block. */
  onRevealSection: (section: string) => void;
  onShellCommand: (command: ShellCommand, value?: string) => void;
}

/** Carries out what an entry of the palette promises. */
export function usePaletteEffects({
  combatView, visible, notify, onRevealSection, onShellCommand,
}: PaletteEffectsOptions) {
  const { apply } = useSheet();
  const { roll } = useDice();
  const reveal = useReveal();

  return useCallback((effect: Exclude<PaletteEffect, { type: 'complete' }>) => {
    const showOnSheet = (section: string, target: Target) => {
      onRevealSection(section);
      if (combatView) onShellCommand('toggle-combat');
      reveal(target);
    };
    switch (effect.type) {
      case 'roll': {
        const { request, afterRoll } = effect;
        roll(request, afterRoll && { onReveal: ({ total }) => apply((current) => afterRoll(current, total)) });
        return;
      }
      case 'change':
        apply(effect.change);
        notify(effect.message, 'success');
        return;
      case 'reveal':
        if (effect.prepare) apply(effect.prepare);
        showOnSheet(effect.section, { selector: effect.selector, takeFocus: effect.takeFocus ?? false });
        return;
      case 'add': {
        const { section } = LIST_TARGETS[effect.listKey];
        let focusField = '';
        apply((current) => {
          const { data, addition } = appendRowForTarget(unfolded(current, [foldField(section)]), effect.listKey, effect.title, effect.quantity);
          focusField = addition.focusField;
          return data;
        });
        if (effect.title) notify(t('paletteAdded', { name: effect.title }), 'success');
        // Loot picked up during a fight is complete with its name: the summary stays open.
        const complete = combatView && effect.listKey === 'inventaire' && effect.title;
        if (visible.has(section) && !complete) showOnSheet(section, { selector: `[data-field="${focusField}"]`, takeFocus: true });
        return;
      }
      case 'link':
        window.open(effect.href, '_blank', 'noopener,noreferrer');
        return;
      case 'preference':
        if (effect.language) setLanguage(effect.language);
        return;
      default:
        onShellCommand(effect.command, effect.value);
    }
  }, [apply, combatView, notify, onRevealSection, onShellCommand, reveal, roll, visible]);
}
