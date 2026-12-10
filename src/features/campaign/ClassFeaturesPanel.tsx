import AddRowButton from '@/shared/ui/fields/AddRowButton';
import Panel from '@/shared/ui/common/SheetPanel';
import { AideddSearchButton } from '@/features/search';
import ListItem from '@/shared/ui/lists/ListItem';
import TextField from '@/shared/ui/fields/TextField';
import SelectField from '@/shared/ui/fields/SelectField';
import { CombatIncludeToggle } from '@/features/combat';
import TextAreaField from '@/shared/ui/fields/TextAreaField';
import FoldButton from '@/shared/ui/fields/FoldButton';
import ListFoldControls from '@/shared/ui/lists/ListFoldControls';
import ListOrderItem from '@/shared/ui/lists/ListOrderItem';
import { CLASS_FEATURES } from '@/shared/sheet/sheetLists';
import { useListPanel } from '@/shared/hooks/useListPanel';
import { useSheet, useSheetFlag } from '@/shared/sheet/SheetContext';
import { CLASS_FEATURE_RESTS, classFeatureRecovery } from '@/shared/sheet/model/classFeatureUsage';
import { t } from '@/shared/i18n';
import { RollExpressionFields } from '@/features/dice';
import ClassFeatureCounter from './ClassFeatureCounter';

export default function ClassFeaturesPanel() {
  const { data } = useSheet();
  const {
    addRow, isOrdering, displayRows, controls, rowProps,
  } = useListPanel(CLASS_FEATURES);

  return (
    <Panel id="capacites" title={t('classFeatures')}>
      <ListFoldControls {...controls} />
      <ul className="capacite-list">
        {displayRows().map((index, position) => (
          <ClassFeatureRow
            key={index}
            title={data[CLASS_FEATURES.field(index)]}
            {...rowProps(index, position)}
          />
        ))}
      </ul>
      {!isOrdering && <AddRowButton label={t('addFeature')} onClick={addRow} />}
    </Panel>
  );
}

function ClassFeatureRow({
  index,
  title,
  isOrdering,
  position,
  rowCount,
  moveRow,
  removable,
  isRowEmpty,
  removeRow,
}) {
  const [folded, setFolded] = useSheetFlag(CLASS_FEATURES.field(index, 'replie'));
  const [innate] = useSheetFlag(CLASS_FEATURES.field(index, 'innee'));
  const featureName = String(title || t('restFeature', { row: index + 1 }));
  if (isOrdering) {
    return (
      <ListOrderItem
        title={title}
        position={position}
        rowCount={rowCount}
        onMove={moveRow}
      />
    );
  }

  return (
    <ListItem
      className={
        folded ? 'folded' : undefined
      }
      bottomRight={(
        <CombatIncludeToggle
          name={CLASS_FEATURES.field(index, 'combat')}
          defaultField={CLASS_FEATURES.field(index)}
          ariaLabel={t('includeFeature', { row: index + 1 })}
        />
      )}
      remove={
        removable
          ? {
            label: t('deleteFeature', { row: index + 1 }),
            requiresConfirmation: !isRowEmpty(index),
            onClick: () => removeRow(index),
          }
          : undefined
      }
    >
      <div className="class-feature-title-line">
        <TextField name={CLASS_FEATURES.field(index)} placeholder={t('title')} aria-label={t('featureTitle', { row: index + 1 })} />
        <AideddSearchButton fieldName={CLASS_FEATURES.field(index)} />
        <FoldButton
          folded={folded}
          onToggle={() => setFolded(!folded)}
          label={t(folded ? 'expandFeature' : 'collapseFeature', { row: index + 1 })}
        />
      </div>
      {(!innate || !folded) && (
        <div className="class-feature-controls">
          {!innate && <ClassFeatureCounter row={index} title={featureName} />}
          {!folded && <ClassFeatureSettings row={index} innate={innate} />}
        </div>
      )}
      {!folded && (
        <TextAreaField name={CLASS_FEATURES.field(index, 'description')} placeholder={t('description')} aria-label={t('featureDescription', { row: index + 1 })} />
      )}
      {!folded && (
        <RollExpressionFields
          field={CLASS_FEATURES.field(index, 'jets')}
          name={featureName}
        />
      )}
    </ListItem>
  );
}

const RECOVERY_OPTIONS = [
  { value: 'none', labelKey: 'featureRecoverNone' },
  { value: 'all', labelKey: 'featureRecoverAll' },
  { value: 'partial', labelKey: 'featureRecoverPartial' },
] as const;

function ClassFeatureSettings({ row, innate }: { row: number; innate: boolean }) {
  const { data } = useSheet();
  return (
    <div className="class-feature-settings">
      <label className="class-feature-field">
        <span>{t('featureMode')}</span>
        <SelectField
          name={CLASS_FEATURES.field(row, 'innee')}
          fallback="false"
          aria-label={t('featureType', { row: row + 1 })}
          options={[
            { value: 'false', labelKey: 'trackUsage' },
            { value: 'true', labelKey: 'innate' },
          ]}
        />
      </label>
      {!innate && (
        <>
          <label className="class-feature-field">
            <span>{t('featureMaximumUses')}</span>
            <TextField name={CLASS_FEATURES.field(row, 'usages_max')} type="number" min="1" step="1" placeholder="1" />
          </label>
          {CLASS_FEATURE_RESTS.map(({ rest, labelKey }) => {
            const recovery = classFeatureRecovery(data, row, rest);
            return (
              <div key={rest} className="class-feature-recovery">
                <label className="class-feature-field">
                  <span>{t(labelKey)}</span>
                  <SelectField
                    name={CLASS_FEATURES.field(row, `recup_${rest}`)}
                    options={RECOVERY_OPTIONS}
                    fallback={recovery.mode}
                  />
                </label>
                {recovery.mode === 'partial' && (
                  <label className="class-feature-amount">
                    <span>{t('featureRecoveredUses')}</span>
                    <TextField
                      name={CLASS_FEATURES.field(row, `recup_${rest}_quantite`)}
                      type="number"
                      min="1"
                      step="1"
                      placeholder="1"
                      aria-label={t('featureRecoveryAmount', { rest: t(labelKey) })}
                    />
                  </label>
                )}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
