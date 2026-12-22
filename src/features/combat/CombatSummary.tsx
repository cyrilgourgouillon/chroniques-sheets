import { useState } from 'react';
import { RestControls } from '@/features/character';
import { castsSpells, type CombatEntry } from '@/features/combat/model';
import { NextRollProvider } from '@/features/dice';
import { t } from '@/shared/i18n';
import { readCombatSummaryLayout } from '@/shared/sheet/combatSummaryLayout';
import { COIN_TYPES } from '@/shared/sheet/currency';
import type { RestRequest } from '@/shared/sheet/requests';
import { useSheet } from '@/shared/sheet/SheetContext';
import SummaryActionBar from './summary/SummaryActionBar';
import { SummaryAttacks, SummaryFeatures, SummaryItems } from './summary/SummaryActions';
import { SummaryAbilities, SummarySkills } from './summary/SummaryChecks';
import SummaryDetailsModal from './summary/SummaryDetailsModal';
import SummaryMagic from './summary/SummaryMagic';
import SummarySection from './summary/SummarySection';
import SummaryShortcuts from './summary/SummaryShortcuts';
import { SummaryDeathSaves, SummaryIdentity, SummaryVitals } from './summary/SummaryVitals';
import { textOr } from './summary/summaryText';

/** The whole character on one page, with every roll and resource of a fight one click away. */
export default function CombatSummary({ restRequest }: { restRequest: RestRequest }) {
  const { data } = useSheet();
  const [details, setDetails] = useState<CombatEntry | null>(null);
  const visible = readCombatSummaryLayout(data.combat_summary_layout);
  const showsMagic = (visible.spellcasting || visible.spellSlots || visible.spells) && castsSpells(data);
  const shortcuts = [
    { shown: visible.attacks, label: t('attacks'), anchor: 'summary-attacks' },
    { shown: visible.classFeatures, label: t('shortcutFeatures'), anchor: 'summary-features' },
    { shown: showsMagic, label: t('shortcutSpells'), anchor: 'summary-spells' },
    { shown: visible.savingThrows || visible.skills, label: t('shortcutChecks'), anchor: visible.savingThrows ? 'summary-checks' : 'summary-skills' },
  ].filter(({ shown }) => shown);

  return (
    <NextRollProvider>
      <article className="combat-summary" aria-label={t('combatSummaryTitle')}>
        <div className="summary-top">
          <SummaryIdentity />
          {visible.statistics ? <SummaryVitals restRequest={restRequest} /> : <RestControls restRequest={restRequest} dialogOnly />}
        </div>
        {visible.savingThrows && <SummaryDeathSaves />}

        <SummaryShortcuts shortcuts={shortcuts} />

        <div className="summary-board">
          {visible.attacks && <SummaryAttacks onDetails={setDetails} />}
          {visible.classFeatures && <SummaryFeatures onDetails={setDetails} />}
          {visible.items && <SummaryItems onDetails={setDetails} />}
          {showsMagic && <SummaryMagic visible={visible} onDetails={setDetails} />}
          {visible.savingThrows && <SummaryAbilities />}
          {visible.skills && <SummarySkills />}
          {visible.coins && (
            <SummarySection title={t('coins')} className="summary-coin-card">
              <dl className="summary-coin-balances">
                {COIN_TYPES.map((coin) => (
                  <div key={coin}>
                    <dt>{t(coin)}</dt>
                    <dd>{textOr(data[coin], '0')}</dd>
                  </div>
                ))}
              </dl>
            </SummarySection>
          )}
          {visible.appearance && (
            <SummarySection title={t('appearance')} className="summary-appearance">
              <p>{typeof data.apparence === 'string' && data.apparence.trim() ? data.apparence : '—'}</p>
            </SummarySection>
          )}
        </div>
        <SummaryActionBar />
        <SummaryDetailsModal entry={details} onClose={() => setDetails(null)} />
      </article>
    </NextRollProvider>
  );
}
