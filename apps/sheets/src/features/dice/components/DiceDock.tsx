import type { ReactNode } from 'react';
import { usePageKeys } from '@/shared/hooks/usePageKeys';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import Icon from '@/shared/ui/common/Icon';
import type { RollMode } from '@chroniques/dice-core';
import { useDice } from '../context/DiceContext';
import { useNextRoll } from '../context/NextRollContext';
import { readFavoriteRolls } from '../model/favoriteRolls';
import { followUpLabel, successText } from '../model/rollText';
import { withSheetValues } from '../model/sheetReferences';
import BareDice from './BareDice';
import DiceTray from './DiceTray';
import LauncherDie from './LauncherDie';
import NextRollPicker from './NextRollPicker';
import { RollChip } from './RollActions';

const MODE_KEYS: Record<string, RollMode | undefined> = { v: 'avantage', x: 'desavantage' };

/** What was just rolled, with what may come next. */
function LastRoll() {
  const { log, rolling, roll } = useDice();
  const last = rolling ? undefined : log[0];
  if (!last) return null;
  return (
    <div className="last-roll" data-critique={last.critical ?? undefined}>
      <span>{last.request.label}</span>
      <strong>{last.strikes ? last.strikes.map(({ result }) => result.total).join(' · ') : last.total}</strong>
      {last.success !== undefined && last.request.target && <span>{successText(last.success, last.request.target)}</span>}
      {last.damage && !last.strikes && (
        <>
          <span>{t('damage')}</span>
          <strong>{last.damage.total}</strong>
        </>
      )}
      <button type="button" className="dock-button" aria-label={t('diceReroll')} title={t('diceReroll')} onClick={() => roll(last.request)}><Icon name="reroll" /></button>
      {last.followUp && (
        <button type="button" className="dock-button last-roll-follow-up" onClick={() => { if (last.followUp) roll(last.followUp); }}>{followUpLabel(last)}</button>
      )}
    </div>
  );
}

interface DiceDockProps {
  trayOpen: boolean;
  onToggleTray: () => void;
  onOpenSettings: () => void;
  /** What may sit on its edge. */
  children?: ReactNode;
}

/** Always at hand while the page scrolls: how the next d20 falls, bare dice, the favorite rolls, and the latest one. */
export default function DiceDock({
  trayOpen, onToggleTray, onOpenSettings, children,
}: DiceDockProps) {
  const { data } = useSheet();
  const next = useNextRoll();
  usePageKeys(({ key }) => {
    const mode = MODE_KEYS[key.toLowerCase()];
    if (mode) next.setMode(next.mode === mode ? 'normal' : mode);
  });
  const favorites = readFavoriteRolls(data);

  return (
    <section className="dock" aria-label={t('diceRoller')} data-open={trayOpen || undefined}>
      <DiceTray isOpen={trayOpen} onClose={onToggleTray} onOpenSettings={onOpenSettings} />
      {children}
      <div className="dock-in">
        <NextRollPicker />
        <BareDice />
        {favorites.length > 0 && (
          <div className="dock-favorites" role="group" aria-label={t('diceFavorites')}>
            {favorites.map((favorite) => <RollChip fromSheet={false} key={`${favorite.name}\n${favorite.expression}`} roll={{ ...favorite, expression: withSheetValues(favorite.expression, data) }} />)}
          </div>
        )}
        <LastRoll />
        <button type="button" id="dice-launcher" className="dock-button" aria-expanded={trayOpen} aria-controls="dice-tray" onClick={onToggleTray}>
          <LauncherDie />
          {t('diceMore')}
        </button>
      </div>
    </section>
  );
}
