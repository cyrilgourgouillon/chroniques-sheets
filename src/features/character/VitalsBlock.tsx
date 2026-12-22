import type { RestRequest } from '@/shared/sheet/requests';
import LabeledField from '@/shared/ui/fields/LabeledField';
import TextField from '@/shared/ui/fields/TextField';
import { MAX_CHARACTER_LEVEL, MIN_CHARACTER_LEVEL } from '@/shared/sheet/character';
import HitPointGauge from '@/shared/sheet/HitPointGauge';
import HpQuickAdjustments from '@/shared/sheet/HpQuickAdjustments';
import { t } from '@/shared/i18n';
import RestControls from './RestControls';
import DeathSaves from './DeathSaves';

const HIT_POINT_FIELDS = [
  { labelKey: 'maxHitPointsShort', name: 'points_vie_max' },
  { labelKey: 'currentHitPointsShort', name: 'points_vie_actuel' },
  { labelKey: 'temporaryHitPointsShort', name: 'points_vie_temp' },
] as const;

const HIT_DICE_FIELDS = [
  { labelKey: 'maxHitDice', name: 'des_vie_max' },
  { labelKey: 'hitDice', name: 'des_vie' },
] as const;

export default function VitalsBlock({ restRequest }: { restRequest: RestRequest }) {
  return (
    <div>
      <div className="vitals-top-grid">
        <div>
          <div className="meta-label">{t('level')}</div>
          <TextField
            name="niveau"
            className="ef big"
            type="number"
            min={MIN_CHARACTER_LEVEL}
            max={MAX_CHARACTER_LEVEL}
          />
        </div>
        <LabeledField label={t('xp')} name="px" className="ef big" />
      </div>

      <h2 className="section-title">{t('hitPoints')}</h2>
      <div className="hp-row">
        {HIT_POINT_FIELDS.map(({ name, labelKey }) => (
          <LabeledField key={name} name={name} label={t(labelKey)} className="ef big" centered />
        ))}
      </div>

      <HitPointGauge />
      <HpQuickAdjustments />

      <DeathSaves />

      <div className="hit-dice-grid">
        {HIT_DICE_FIELDS.map(({ name, labelKey }) => (
          <LabeledField key={name} name={name} label={t(labelKey)} className="ef big" />
        ))}
      </div>

      <RestControls restRequest={restRequest} />
    </div>
  );
}
