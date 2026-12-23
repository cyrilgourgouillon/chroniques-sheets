import { useState } from 'react';
import {
  DEFAULT_DICE_SET, DICE_SET_FIELD, DICE_SETS, diceSetOf, SetPhoto,
} from '@/features/dice';
import { useArmedAction } from '@/shared/hooks/useArmedAction';
import { t } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  FINDS, forgetCollection, FOUND_SETS, hasNotebook, useCollection,
} from './model';

/** The dice of the character, among those already found. Until the first one, there is nothing to tell. */
export default function DiceSetPicker() {
  const { data, update } = useSheet();
  const collection = useCollection();
  const { found } = collection;
  const chosen = diceSetOf(data);
  const [isForgotten, setIsForgotten] = useState(false);
  const { armed, trigger, disarm } = useArmedAction(() => {
    forgetCollection();
    // The other characters keep the dice they hold.
    if (chosen !== DEFAULT_DICE_SET) update(DICE_SET_FIELD, DEFAULT_DICE_SET);
    setIsForgotten(true);
  });
  const sets = DICE_SETS.filter(({ id }) => id === DEFAULT_DICE_SET || id === chosen || found.includes(id));
  if (sets.length < 2) return isForgotten ? <p className="hint" role="status">{t('collectionForgotten')}</p> : null;
  const missing = FOUND_SETS.length - found.length;
  const story = FINDS.find(({ set }) => set === chosen);
  return (
    <div className="dice-sets">
      <h4 id="dice-sets-title">{t('diceSet')}</h4>
      <div role="radiogroup" aria-labelledby="dice-sets-title">
        {sets.map(({ id, nameKey }) => (
          <label key={id}>
            <input type="radio" name="dice-set" checked={id === chosen} onChange={() => update(DICE_SET_FIELD, id)} />
            <SetPhoto set={id} />
            <b>{t(nameKey)}</b>
          </label>
        ))}
      </div>
      <p className="hint">{story ? t(story.storyKey) : t('gemStory')}</p>
      {missing > 0 && <p className="hint">{t(missing === 1 ? 'oneSetMissing' : 'setsMissing', { count: missing })}</p>}
      {missing > 0 && hasNotebook(collection) && <p className="hint">{t('diceNotebookHint')}</p>}
      <div className="dice-sets-actions">
        <button type="button" className="quiet" data-armed={armed || undefined} onClick={trigger} onBlur={disarm}>{t(armed ? 'confirmForgetCollection' : 'forgetCollection')}</button>
      </div>
    </div>
  );
}
