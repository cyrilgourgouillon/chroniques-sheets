import { t } from '@/shared/i18n';
import { useEffect, useState } from 'react';
import { appendRowForTarget } from '@/features/search/model/rowAddition';
import type { AddListKey } from '@/features/search/model/listTargets';
import type { NotifyStatus } from '@/shared/types/status';

type Apply = (transform: (current: Record<string, unknown>) => Record<string, unknown>) => void;

type ScrollTarget = {
  selector: string;
  focusTarget?: boolean;
};

type AddRowTarget = ScrollTarget & {
  action: 'add';
  listKey: AddListKey;
  prefillValue?: string;
  prefillQuantity?: number;
};

export type PendingTarget = ScrollTarget | AddRowTarget;

const isAddRow = (target: PendingTarget): target is AddRowTarget => 'action' in target;

function reveal(selector: string, focus: boolean) {
  const target = document.querySelector<HTMLElement>(selector);
  target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (focus) target?.focus({ preventScroll: true });
}

/**
 * Search-triggered additions are model operations. The hook never finds or
 * clicks an "add" button; it waits one frame for the target to render, then
 * scrolls/focuses it.
 */
export function usePendingTarget(apply: Apply, notify: NotifyStatus) {
  const [pending, setPending] = useState<PendingTarget | null>(null);

  useEffect(() => {
    if (!pending) return undefined;
    const frame = window.requestAnimationFrame(() => {
      if (!isAddRow(pending)) {
        reveal(pending.selector, Boolean(pending.focusTarget));
        setPending(null);
        return;
      }
      let focusField = '';
      apply((current) => {
        const result = appendRowForTarget(
          current,
          pending.listKey,
          pending.prefillValue || '',
          pending.prefillQuantity,
        );
        focusField = result.addition.focusField;
        return result.data;
      });
      if (pending.listKey === 'inventaire') {
        notify(
          pending.prefillValue
            ? t('inventoryItemAdded', { amount: pending.prefillQuantity || 1, name: pending.prefillValue })
            : t('inventoryEntryAdded'),
          'success',
        );
      }
      setPending({ selector: `[data-field="${focusField}"]`, focusTarget: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [apply, notify, pending]);

  return setPending;
}
