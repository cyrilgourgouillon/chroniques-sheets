import type { ReactNode } from 'react';
import { PixelAvatar } from '@/features/appearance';
import { DeathSaveRoll, RestControls } from '@/features/character';
import {
  derivedInitiative, derivedPassivePerception, formatModifier, initiativeBonus, needsDeathSaves, proficiencyBonus,
} from '@/features/character/model';
import { RollButton } from '@/features/dice';
import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import HitPointGauge from '@/shared/sheet/HitPointGauge';
import HpQuickAdjustments from '@/shared/sheet/HpQuickAdjustments';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { RestRequest } from '@/shared/sheet/requests';
import Checkbox from '@/shared/ui/fields/Checkbox';
import { range } from '@/shared/utils/range';
import { modifierOr, textOr } from './summaryText';

function Stat({ label, value, note }: { label: string; value: ReactNode; note?: string | false }) {
  return (
    <div className="summary-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </div>
  );
}

export function SummaryIdentity() {
  const { data } = useSheet();
  const identity = [
    t('levelNumber', { level: textOr(data.niveau, '1') }),
    fieldText(data.espece).trim(),
    [data.classe, data.sous_classe].map((value) => fieldText(value).trim()).filter(Boolean).join(' / '),
  ].filter(Boolean).join(' · ');
  return (
    <header className="summary-identity">
      <PixelAvatar data={data} />
      <div>
        <h2>{textOr(data.nom_personnage, t('unnamed'))}</h2>
        <p>{identity}</p>
      </div>
    </header>
  );
}

/** Everything the table asks for before an action: hit points, defences, initiative, and the rests. */
export function SummaryVitals({ restRequest }: { restRequest: RestRequest }) {
  const { data } = useSheet();
  const temporary = fieldText(data.points_vie_temp).trim();
  return (
    <div className="summary-stat-strip">
      <div className="summary-hit-points">
        <div className="summary-stat">
          <span>{t('hitPointsLabel')}</span>
          <div>
            <strong>
              {textOr(data.points_vie_actuel)}
              <span>{` / ${textOr(data.points_vie_max)}`}</span>
            </strong>
            {temporary && temporary !== '0' && (
              <small>{t('temporaryHitPointsSummary', { amount: temporary })}</small>
            )}
          </div>
        </div>
        <HpQuickAdjustments />
        <HitPointGauge />
      </div>
      <Stat label={t('ac')} value={textOr(data.classe_armure)} note={data.bouclier === 'true' && t('activeShield')} />
      <RollButton label={t('initiative')} bonus={initiativeBonus(data)} className="summary-stat summary-stat-roll">
        <span>{t('initiative')}</span>
        <strong>{modifierOr(data.initiative, derivedInitiative(data))}</strong>
      </RollButton>
      <Stat label={t('speed')} value={textOr(data.vitesse)} />
      <Stat label={t('proficiencyLabel')} value={formatModifier(proficiencyBonus(data))} />
      <Stat label={t('passivePerceptionShort')} value={textOr(data.perception_passive, String(derivedPassivePerception(data)))} />
      <label className="summary-stat summary-inspiration">
        <span>{t('inspiration')}</span>
        <Checkbox name="inspiration" />
      </label>
      <RestControls restRequest={restRequest} />
    </div>
  );
}

function DeathMarks({ name, label, tone }: { name: string; label: string; tone: string }) {
  return (
    <div className={`summary-death-group ${tone}`} role="group" aria-label={label}>
      <span aria-hidden="true">{label}</span>
      {range(3).map((index) => (
        <Checkbox key={index} name={`${name}_${index + 1}`} aria-label={t('numberedSave', { label, number: index + 1 })} />
      ))}
    </div>
  );
}

/** Stays out of the way until the character falls. Always printed: on paper, that moment is unknown. */
export function SummaryDeathSaves() {
  const { data } = useSheet();
  return (
    <div className="summary-death-saves" data-dormant={!needsDeathSaves(data) || undefined}>
      <DeathSaveRoll />
      <DeathMarks name="mort_succes" label={t('successes')} tone="success" />
      <DeathMarks name="mort_echecs" label={t('failures')} tone="failure" />
    </div>
  );
}
