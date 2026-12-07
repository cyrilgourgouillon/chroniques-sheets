import AddRowButton from '@/shared/ui/fields/AddRowButton';
import Panel from '@/shared/ui/common/SheetPanel';
import { AideddSearchButton } from '@/features/search';
import ListItem from '@/shared/ui/lists/ListItem';
import TextField from '@/shared/ui/fields/TextField';
import Checkbox from '@/shared/ui/fields/Checkbox';
import SelectField from '@/shared/ui/fields/SelectField';
import { CombatIncludeToggle } from '@/features/combat';
import TextAreaField from '@/shared/ui/fields/TextAreaField';
import FoldButton from '@/shared/ui/fields/FoldButton';
import ListFoldControls from '@/shared/ui/lists/ListFoldControls';
import ListOrderItem from '@/shared/ui/lists/ListOrderItem';
import { CLASS_FEATURES, CLASS_FEATURES_USED } from '@/shared/sheet/sheetLists';
import { useListPanel } from '@/shared/hooks/useListPanel';
import { useSheet, useSheetFlag } from '@/shared/sheet/SheetContext';

import { t } from '@/shared/i18n';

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
  const featureTypeField = CLASS_FEATURES.field(index, 'innee');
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
            label: `Supprimer la capacité ${index + 1}`,
            requiresConfirmation: !isRowEmpty(index),
            onClick: () => removeRow(index),
          }
          : undefined
      }
    >
      <div className="class-feature-title-line">
        <TextField name={CLASS_FEATURES.field(index)} placeholder={t('title')} aria-label={t('featureTitle', { row: index + 1 })} />
        <SelectField
          name={featureTypeField}
          className="ef class-feature-type-select"
          fallback="false"
          aria-label={t('featureType', { row: index + 1 })}
          options={[
            { value: 'false', label: "🔋 Suivi d'usage", labelKey: 'trackUsage' as const },
            { value: 'true', label: '✨ Innée', labelKey: 'innateWithIcon' as const },
          ]}
        />
        <AideddSearchButton fieldName={CLASS_FEATURES.field(index)} />
        <FoldButton
          folded={folded}
          onToggle={() => setFolded(!folded)}
          label={folded ? `D\u00e9plier la capacit\u00e9 ${index + 1}` : `Replier la capacit\u00e9 ${index + 1}`}
        />
      </div>
      {!folded && (
        <>
          <TextAreaField name={CLASS_FEATURES.field(index, 'description')} placeholder={t('description')} aria-label={t('featureDescription', { row: index + 1 })} />
          <div className="capacite-options">
            {!innate && (
              <>
                <label className="capacite-used">
                  <Checkbox name={CLASS_FEATURES_USED.field(index)} />
                  {' '}
                  {t('used')}
                </label>
                <span>{t('resetAfter')}</span>
                <label>
                  <Checkbox name={CLASS_FEATURES.field(index, 'repos_court')} />
                  {' '}
                  {t('shortRest')}
                </label>
                <label>
                  <Checkbox name={CLASS_FEATURES.field(index, 'repos_long')} />
                  {' '}
                  {t('longRest')}
                </label>
              </>
            )}
          </div>
        </>
      )}
    </ListItem>
  );
}
