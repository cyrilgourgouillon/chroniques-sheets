import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Modal from '@/shared/ui/common/Modal';
import { afterLongRest, afterShortRest, classFeatureUsedFields } from '@/features/character/model';
import { useSheet } from '@/shared/sheet/SheetContext';
import { spellSlotRows, usesPactMagic } from '@/features/magic/model';

import { t } from '@/shared/i18n';

const RESTS = [
  {
    rest: 'court',
    icon: '☕',
    name: 'Repos court',
    effect: 'Efface les jets de sauvegarde contre la mort et récupère les capacités « repos court »',
    transform: afterShortRest,
  },
  {
    rest: 'long',
    icon: '🌙',
    name: 'Repos long',
    effect: 'PV au maximum, PV temporaires effacés, dés de vie, emplacements de sorts et capacités récupérés',
    transform: afterLongRest,
  },
];

const marked = (value) => value === true || value === 'true';
const displayValue = (value) => (value === undefined || value === '' ? '—' : value);

function restChanges(data, nextData, rest) {
  const changes = [];
  const deathSaves = [
    { key: 'mort_succes', label: 'Succès' },
    { key: 'mort_echecs', label: 'Échecs' },
  ];

  deathSaves.forEach(({ key, label }) => {
    const count = (source) => [1, 2, 3].filter((index) => marked(source[`${key}_${index}`])).length;
    const before = count(data);
    const after = count(nextData);
    if (before !== after) changes.push({ label: `Jets de sauvegarde contre la mort, ${label.toLowerCase()}`, before, after });
  });

  classFeatureUsedFields(data, rest).forEach((usedField) => {
    if (!marked(data[usedField]) || marked(nextData[usedField])) return;
    const row = usedField.replace('capacite_utilisee', '');
    changes.push({
      label: String(data[`capacite${row}`] || `Capacité ${row}`),
      before: 'Utilisée',
      after: 'Disponible',
    });
  });

  const beforeHp = displayValue(data.points_vie_actuel);
  const afterHp = displayValue(nextData.points_vie_actuel);
  if (beforeHp !== afterHp) {
    const maxHp = displayValue(nextData.points_vie_max);
    changes.push({ label: 'Points de vie actuels', before: beforeHp, after: `${afterHp}${afterHp !== '—' ? ` / ${maxHp}` : ''}` });
  }

  const beforeTempHp = Number.parseInt(data.points_vie_temp, 10) || 0;
  const afterTempHp = Number.parseInt(nextData.points_vie_temp, 10) || 0;
  if (beforeTempHp !== afterTempHp) changes.push({ label: 'Points de vie temporaires', before: beforeTempHp, after: afterTempHp });

  const beforeHitDice = displayValue(data.des_vie);
  const afterHitDice = displayValue(nextData.des_vie);
  if (beforeHitDice !== afterHitDice) {
    const maxHitDice = displayValue(nextData.des_vie_max);
    changes.push({
      label: 'Dés de vie',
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
        label: `Emplacements de sorts, niveau ${spellLevel}`,
        before: `${spent}/${total} dépensé${spent > 1 ? 's' : ''}`,
        after: `${after.spent}/${after.total} dépensé${after.spent > 1 ? 's' : ''}`,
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

  const preview = selectedRest ? restChanges(data, selectedRest.transform(data), selectedRest.rest) : [];
  const confirmRest = () => {
    if (!selectedRest) return;
    const restName = selectedRest.name;
    const restIcon = selectedRest.icon;
    apply(selectedRest.transform);
    setCompletedRest({ name: restName, icon: restIcon });
    window.clearTimeout(statusTimerRef.current);
    statusTimerRef.current = window.setTimeout(() => setCompletedRest(null), 2200);
    setSelectedRest(null);
  };

  return (
    <>
      <div className="rest-row">
        {RESTS.map(({
          icon, name, effect, transform, rest,
        }) => (
          <button
            key={name}
            type="button"
            className="sheet-button rest-button"
            title={t(`${name} : ${effect}`)}
            onClick={() => setSelectedRest({
              icon, name, effect, transform, rest,
            })}
          >
            {icon}
            {' '}
            {name}
          </button>
        ))}
      </div>
      {completedRest && createPortal(
        <div
          className="rest-success-overlay"
          role="status"
          aria-label={t(`${completedRest.name} terminé`)}
        >
          <div className="rest-success-content">
            <span className="rest-success-emoji" aria-hidden="true">{completedRest.icon}</span>
            <span className="rest-success-label">{t('Repos terminé')}</span>
          </div>
        </div>,
        document.querySelector('main'),
      )}
      <Modal
        isOpen={Boolean(selectedRest)}
        onClose={() => setSelectedRest(null)}
        title={selectedRest ? `${selectedRest.icon} ${selectedRest.name}` : ''}
        eyebrow={t('Confirmation')}
        closeLabel={t('Fermer la confirmation de repos')}
        className="app-modal--rest"
      >
        {selectedRest && (
          <div className="rest-dialog-content">
            <p className="rest-dialog-description">{selectedRest.effect}</p>
            {selectedRest.rest === 'court' && usesPactMagic(data) && (
              <p className="rest-dialog-note">{t('Magie de pacte : les emplacements d’occultiste/warlock dépensés reviennent après ce repos court.')}</p>
            )}
            <h3>{t('Changements prévus')}</h3>
            {preview.length ? (
              <ul className="rest-change-list">
                {preview.map(({ label, before, after }, index) => (
                  <li key={`${label}-${index}`}>
                    <span>{label}</span>
                    <strong>
                      <span className="rest-change-before">{before}</span>
                      {' '}
                      <span aria-hidden="true">{t('→')}</span>
                      {' '}
                      <span className="rest-change-after">{after}</span>
                    </strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rest-no-changes">{t('Aucune statistique suivie ne changera avec ce repos.')}</p>
            )}
            <div className="rest-dialog-actions">
              <button type="button" className="sheet-button" onClick={() => setSelectedRest(null)}>{t('Annuler')}</button>
              <button type="button" className="sheet-button rest-confirm" onClick={confirmRest}>{t('Confirmer le repos')}</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
