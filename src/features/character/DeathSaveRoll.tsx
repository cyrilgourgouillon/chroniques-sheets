import { afterDeathSave, areDeathSavesOver } from '@/features/character/model';
import {
  DieIcon, RollModeButton, ROLL_MODES, useDice,
} from '@/features/dice';
import { useSheet } from '@/shared/sheet/SheetContext';
import { t } from '@/shared/i18n';

/** Rolls a death save, then ticks its result on the sheet. */
export default function DeathSaveRoll() {
  const { data, apply } = useSheet();
  const { rollCheck } = useDice();
  const over = areDeathSavesOver(data);
  return (
    <RollModeButton
      label={t('deathSave')}
      buttonLabel={over ? t('deathSavesOver') : undefined}
      className="sheet-button death-save-roll"
      modes={ROLL_MODES}
      disabled={over}
      onRoll={(mode) => rollCheck(t('deathSave'), 0, mode, {
        onReveal: ({ total }) => apply((current) => afterDeathSave(current, total)),
      })}
    >
      <DieIcon />
      {t('rollDeathSave')}
    </RollModeButton>
  );
}
