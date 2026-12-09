import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Modal from '@/shared/ui/common/Modal';
import { afterLongRest, afterShortRest } from '@/features/character/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import { CLASS_FEATURES } from '@/shared/sheet/sheetLists';
import { listRowCount } from '@/shared/sheet/model';
import { classFeatureUsage } from '@/shared/sheet/model/classFeatureUsage';
import { range } from '@/shared/utils/range';
import { spellSlotRows, usesPactMagic } from '@/features/magic/model';

import { t } from '@/shared/i18n';

const RESTS = [
  {
    rest: 'court',
    icon: '☕',
    nameKey: 'shortRest',
    effectKey: 'shortRestEffect',
    transform: afterShortRest,
  },
  {
    rest: 'long',
    icon: '🌙',
    nameKey: 'longRest',
    effectKey: 'longRestEffect',
    transform: afterLongRest,
  },
] as const;

const marked = (value) => value === true || value === 'true';
const displayValue = (value) => (value === undefined || value === '' ? '—' : value);

const spentSlots = (spent: number, total: number) => t(spent > 1 ? 'slotsSpent' : 'slotSpent', { spent, total });

function restChanges(data, nextData) {
  const changes = [];
  const deathSaves = [
    { key: 'mort_succes', label: t('restSaveSuccesses') },
    { key: 'mort_echecs', label: t('restSaveFailures') },
  ];

  deathSaves.forEach(({ key, label }) => {
    const count = (source) => [1, 2, 3].filter((index) => marked(source[`${key}_${index}`])).length;
    const before = count(data);
    const after = count(nextData);
    if (before !== after) changes.push({ label, before, after });
  });

  range(listRowCount(data, CLASS_FEATURES)).forEach((row) => {
    const before = classFeatureUsage(data, row);
    const after = classFeatureUsage(nextData, row);
    if (!before || !after || before.remaining === after.remaining) return;
    changes.push({
      label: String(data[CLASS_FEATURES.field(row)] || t('restFeature', { row: row + 1 })),
      before: t('featureUsageCount', before),
      after: t('featureUsageCount', after),
    });
  });

  const beforeHp = displayValue(data.points_vie_actuel);
  const afterHp = displayValue(nextData.points_vie_actuel);
  if (beforeHp !== afterHp) {
    const maxHp = displayValue(nextData.points_vie_max);
    changes.push({ label: t('currentHitPoints'), before: beforeHp, after: `${afterHp}${afterHp !== '—' ? ` / ${maxHp}` : ''}` });
  }

  const beforeTempHp = Number.parseInt(data.points_vie_temp, 10) || 0;
  const afterTempHp = Number.parseInt(nextData.points_vie_temp, 10) || 0;
  if (beforeTempHp !== afterTempHp) changes.push({ label: t('temporaryHitPoints'), before: beforeTempHp, after: afterTempHp });

  const beforeHitDice = displayValue(data.des_vie);
  const afterHitDice = displayValue(nextData.des_vie);
  if (beforeHitDice !== afterHitDice) {
    const maxHitDice = displayValue(nextData.des_vie_max);
    changes.push({
      label: t('hitDice'),
      before: beforeHitDice,
      after: afterHitDice !== '—' && maxHitDice !== '—' ? `${afterHitDice} / ${maxHitDice}` : afterHitDice,
    });
  }

  const beforeSlots = spellSlotRows(data);
  const afterSlots = spellSlotRows(nextData);
  beforeSlots.forEach(({ spellLevel, total, spent }) => {
    const after = afterSlots.find((row) => row.spellLevel === spellLevel);
    if (spent !== after.spent) {
      changes.push({
        label: t('restSpellSlots', { level: spellLevel }),
        before: spentSlots(spent, total),
        after: spentSlots(after.spent, after.total),
      });
    }
  });

  return changes;
}

export default function RestControls({ restRequest }) {
  const { data, apply } = useSheet();
  const [selectedRest, setSelectedRest] = useState(null);
  const [completedRest, setCompletedRest] = useState(null);
  const statusTimerRef = useRef(null);

  useEffect(() => () => window.clearTimeout(statusTimerRef.current), []);

  useEffect(() => {
    if (restRequest.id === 0) return;
    const rest = RESTS.find((option) => option.rest === restRequest.rest);
    if (rest) setSelectedRest(rest);
  }, [restRequest]);

  const preview = selectedRest ? restChanges(data, selectedRest.transform(data)) : [];
  const confirmRest = () => {
    if (!selectedRest) return;
    apply(selectedRest.transform);
    setCompletedRest(selectedRest);
    window.clearTimeout(statusTimerRef.current);
    statusTimerRef.current = window.setTimeout(() => setCompletedRest(null), 2200);
    setSelectedRest(null);
  };

  return (
    <>
      <div className="rest-row">
        {RESTS.map((option) => (
          <button
            key={option.rest}
            type="button"
            className="sheet-button rest-button"
            title={t('restDescription', { name: t(option.nameKey), effect: t(option.effectKey) })}
            onClick={() => setSelectedRest(option)}
          >
            {option.icon}
            {' '}
            {t(option.nameKey)}
          </button>
        ))}
      </div>
      {completedRest && createPortal(
        <div
          className="rest-success-overlay"
          role="status"
          aria-label={t('restCompleted', { name: t(completedRest.nameKey) })}
        >
          <div className="rest-success-content">
            <span className="rest-success-emoji" aria-hidden="true">{completedRest.icon}</span>
            <span className="rest-success-label">{t('restComplete')}</span>
          </div>
        </div>,
        document.querySelector('main'),
      )}
      <Modal
        isOpen={Boolean(selectedRest)}
        onClose={() => setSelectedRest(null)}
        title={selectedRest ? `${selectedRest.icon} ${t(selectedRest.nameKey)}` : ''}
        eyebrow={t('confirmation')}
        closeLabel={t('closeRestConfirmation')}
        className="app-modal--rest"
      >
        {selectedRest && (
          <div className="rest-dialog-content">
            <p className="rest-dialog-description">{t(selectedRest.effectKey)}</p>
            {selectedRest.rest === 'court' && usesPactMagic(data) && (
              <p className="rest-dialog-note">{t('shortRestPactMagicHint')}</p>
            )}
            <h3>{t('changesPreview')}</h3>
            {preview.length ? (
              <ul className="rest-change-list">
                {preview.map(({ label, before, after }, index) => (
                  <li key={`${label}-${index}`}>
                    <span>{label}</span>
                    <strong>
                      <span className="rest-change-before">{before}</span>
                      {' '}
                      <span aria-hidden="true">→</span>
                      {' '}
                      <span className="rest-change-after">{after}</span>
                    </strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rest-no-changes">{t('restNoChanges')}</p>
            )}
            <div className="rest-dialog-actions">
              <button type="button" className="sheet-button" onClick={() => setSelectedRest(null)}>{t('cancel')}</button>
              <button type="button" className="sheet-button rest-confirm" onClick={confirmRest}>{t('confirmRest')}</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
