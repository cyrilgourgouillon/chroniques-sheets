import { useEffect } from 'react';
import { remember, useCollection } from '@/features/collection';
import { diceSetOf, openDiceSets, ShownThrow } from '@/features/dice';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';

/** Each set of the notebook throws its own, all at the same time. */
export default function EveryDie({ who, onEnd }: { who: string; onEnd: () => void }) {
  const { data } = useSheet();
  const set = diceSetOf(data);
  const sets = openDiceSets(useCollection().found, set).map(({ id }) => id);
  useEffect(() => remember('everyDie', who), [who]);
  return <ShownThrow set={set} company={sets} natural={null} title={t('secretEveryDie')} onEnd={onEnd} />;
}
