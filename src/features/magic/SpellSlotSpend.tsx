import { useState } from 'react';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { SPELLS } from '@/shared/sheet/sheetLists';
import Modal from '@/shared/ui/common/Modal';
import {
  isCantrip, spellSlotRows, spendSpellSlot,
} from './model';

export default function SpellSlotSpend({ row, slots, compact = false }: {
  row: number;
  slots: ReturnType<typeof spellSlotRows>;
  compact?: boolean;
}) {
  const { data, apply } = useSheet();
  const [open, setOpen] = useState(false);
  const name = String(data[SPELLS.field(row, 'nom')] ?? '').trim();
  const level = Number(data[SPELLS.field(row, 'niveau')]);
  if (!name || isCantrip(data, row) || !Number.isInteger(level) || level < 1) return null;

  const eligible = slots.filter((slot) => slot.total > 0 && slot.spellLevel >= level);
  const remaining = eligible.reduce((count, slot) => count + slot.total - slot.spent, 0);
  const spend = (slotLevel: number) => {
    apply((current) => spendSpellSlot(current, slotLevel));
    setOpen(false);
  };

  return (
    <div className="spell-slot-spend">
      <button
        type="button"
        className="sheet-button"
        aria-haspopup="dialog"
        aria-label={t('spendSlotForSpell', { name, count: remaining })}
        title={compact ? t('spendSlotForSpell', { name, count: remaining }) : undefined}
        onClick={() => setOpen(true)}
        disabled={remaining === 0}
      >
        {compact ? t('spendSlotShort') : t('spendSlot', { count: remaining })}
      </button>
      <Modal
        isOpen={open}
        title={t('chooseSpellSlot', { name })}
        className="app-modal--spell-choice"
        initialFocus=".spell-choice:not(:disabled)"
        onClose={() => setOpen(false)}
      >
        <div className="spell-choices">
          {eligible.map((slot) => (
            <button
              key={slot.spellLevel}
              type="button"
              className="sheet-button spell-choice"
              disabled={slot.spent === slot.total}
              onClick={() => spend(slot.spellLevel)}
            >
              {t('spellSlotAvailability', { level: slot.spellLevel, remaining: slot.total - slot.spent, total: slot.total })}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
