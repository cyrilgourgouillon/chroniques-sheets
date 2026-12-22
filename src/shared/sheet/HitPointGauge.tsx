import { fieldInteger } from './fieldText';
import { useSheet } from './SheetContext';

/** How badly hurt the character is, at a glance. The numbers next to it say it to screen readers. */
export default function HitPointGauge() {
  const { data } = useSheet();
  const maximum = fieldInteger(data.points_vie_max);
  if (!(maximum > 0)) return null;
  const current = Math.max(0, fieldInteger(data.points_vie_actuel) || 0);
  const temporary = Math.max(0, fieldInteger(data.points_vie_temp) || 0);
  const share = Math.min(1, current / maximum);
  let state = 'steady';
  if (share <= 0.25) state = 'critical';
  else if (share <= 0.5) state = 'hurt';
  return (
    <div className="hit-point-gauge" data-state={state} aria-hidden="true">
      <span style={{ width: `${share * 100}%` }} />
      {temporary > 0 && <span className="hit-point-gauge-temporary" style={{ width: `${Math.min(1, temporary / maximum) * 100}%` }} />}
    </div>
  );
}
