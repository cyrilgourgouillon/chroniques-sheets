import { readyRollExpressions, RollAct } from '@/features/dice';
import { castsSpells } from '@/features/magic/model';
import { t } from '@/shared/i18n';
import { useEditing } from '@/shared/sheet/editing';
import { fieldText } from '@/shared/sheet/fieldText';
import { adjustClassFeatureUses, classFeatureUsage } from '@/shared/sheet/model/classFeatureUsage';
import { filledRows, type NamedRow } from '@/shared/sheet/rowLists';
import { useSheet } from '@/shared/sheet/SheetContext';
import { CLASS_FEATURES } from '@/shared/sheet/sheetLists';
import type { SheetData } from '@/shared/sheet/types';
import Beads from '@/shared/ui/blocks/Beads';
import Block from '@/shared/ui/blocks/Block';
import { Away, Card } from '@/shared/ui/blocks/Card';
import { recoveryText } from './model/recoveryText';

const rollsOf = (data: SheetData, row: number) => readyRollExpressions(data, CLASS_FEATURES.field(row, 'jets'));

function FeatureCard({ row, title }: NamedRow) {
  const { data, apply } = useSheet();
  const usage = classFeatureUsage(data, row);
  const rolls = rollsOf(data, row);
  const awayField = CLASS_FEATURES.field(row, 'combat');
  const name = title || t('untitled');
  return (
    <Card
      list="capacites"
      row={row}
      title={title}
      body={fieldText(data[CLASS_FEATURES.field(row, 'description')])}
      away={{ field: awayField, value: data[awayField] === 'false' }}
      slim={!usage && !rolls.length}
      searchable
    >
      {(usage || rolls.length > 0) && (
        <div className="acts">
          {rolls.map((item, index) => <RollAct key={index} roll={item} owner={name} />)}
          {usage && (
            <div className="uses">
              <Beads
                total={usage.maximum}
                spent={usage.spent}
                label={name}
                onSpend={() => apply((current) => adjustClassFeatureUses(current, row, 1))}
                onRestore={() => apply((current) => adjustClassFeatureUses(current, row, -1))}
              />
              <small>{recoveryText(data, row) || t('neverRecovers')}</small>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

export default function Features() {
  const { data } = useSheet();
  const { edit, add } = useEditing();
  const rows = filledRows(data, 'capacites');
  const isAway = ({ row }: NamedRow) => data[CLASS_FEATURES.field(row, 'combat')] === 'false';
  const isPassive = ({ row }: NamedRow) => !classFeatureUsage(data, row) && !rollsOf(data, row).length;
  const handy = rows.filter((feature) => !isAway(feature));
  const away = rows.filter(isAway);
  const active = handy.filter((feature) => !isPassive(feature));
  const passive = handy.filter(isPassive);
  return (
    <Block
      title={t('features')}
      id="capacites"
      chapter="combat"
      addLabel={t('addFeature')}
      onAdd={() => add('capacites')}
      onOrder={rows.length > 1 ? () => edit({ kind: 'order', list: 'capacites' }) : undefined}
    >
      {active.length > 0 && <ul className="cards">{active.map((feature) => <FeatureCard key={feature.row} {...feature} />)}</ul>}
      {passive.length > 0 && (
        <div className="passive">
          <h3>{t('alwaysActive')}</h3>
          <ul>{passive.map((feature) => <FeatureCard key={feature.row} {...feature} />)}</ul>
        </div>
      )}
      <Away label={t('putAwayList')} names={away.map(({ title }) => title || t('untitled'))}>
        {away.map((feature) => <FeatureCard key={feature.row} {...feature} />)}
      </Away>
      {!rows.length && <p className="empty">{t('emptyFeatures')}</p>}
      {/* The magic block only comes with a first spell: this is where it starts. */}
      {!castsSpells(data) && (
        <p className="first-spell">
          {t('castsSpellsQuestion')}
          {' '}
          <button type="button" className="quiet" onClick={() => add('sorts')}>{t('addSpell')}</button>
        </p>
      )}
    </Block>
  );
}
