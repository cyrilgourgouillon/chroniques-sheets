import { useState } from 'react';
import {
  DEFAULT_DICE_SET, DICE_SET_FIELD, diceSetOf, hasRandomDice, openDiceSets, RANDOM_DICE, SetPhoto,
} from '@/features/dice';
import { useArmedAction } from '@/shared/hooks/useArmedAction';
import { t } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import { DEFAULT_THEME } from '@/shared/sheet/defaults';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import { isFoundTheme } from '@/shared/theme';
import {
  FINDS, forgetCollection, GIVEN_SETS, hasNotebook, RAREST_SET, useCollection,
} from './model';
import SealedSet from './SealedSet';

/** The dice of the character, among those already found. Until the first one, there is nothing to tell. */
export default function DiceSetPicker() {
  const { data, update } = useSheet();
  const collection = useCollection();
  const { found } = collection;
  const { plainSheet } = usePreferences();
  const isRandom = hasRandomDice(data);
  const chosen = isRandom ? undefined : diceSetOf(data);
  const [isForgotten, setIsForgotten] = useState(false);
  const { armed, trigger, disarm } = useArmedAction(() => {
    forgetCollection();
    // The other characters keep the dice they hold.
    if (chosen !== DEFAULT_DICE_SET) update(DICE_SET_FIELD, DEFAULT_DICE_SET);
    if (isFoundTheme(fieldText(data.theme))) update('theme', DEFAULT_THEME);
    setIsForgotten(true);
  });
  const sets = openDiceSets(found, chosen);
  if (sets.length < 2) return isForgotten ? <p className="hint" role="status">{t('collectionForgotten')}</p> : null;
  const missing = GIVEN_SETS.filter((set) => !found.includes(set)).length;
  const story = FINDS.find(({ set }) => set === chosen);
  return (
    <div className="dice-sets">
      <h3 id="dice-sets-title">{t('diceSet')}</h3>
      <div role="radiogroup" aria-labelledby="dice-sets-title">
        {sets.map(({ id, nameKey }) => (
          <label key={id}>
            <input type="radio" name="dice-set" checked={id === chosen} onChange={() => update(DICE_SET_FIELD, id)} />
            <SetPhoto set={id} />
            <b>{t(nameKey)}</b>
          </label>
        ))}
        <label className="random-dice">
          <input type="radio" name="dice-set" checked={isRandom} onChange={() => update(DICE_SET_FIELD, RANDOM_DICE)} />
          <span>
            <b>{t('randomDice')}</b>
            {t('randomDiceHint')}
          </span>
        </label>
      </div>
      {/* Where they come from, and what is still missing, are for who plays along. */}
      {!plainSheet && (
        <>
          {!isRandom && <p className="hint">{story ? t(story.storyKey) : t('gemStory')}</p>}
          {missing > 0 && <p className="hint">{t(missing === 1 ? 'oneSetMissing' : 'setsMissing', { count: missing })}</p>}
          {missing > 0 && hasNotebook(collection) && <p className="hint">{t('diceNotebookHint')}</p>}
          {!found.includes(RAREST_SET) && <SealedSet />}
          <div className="dice-sets-actions">
            <button type="button" className="quiet" data-armed={armed || undefined} onClick={trigger} onBlur={disarm}>{t(armed ? 'confirmForgetCollection' : 'forgetCollection')}</button>
          </div>
        </>
      )}
    </div>
  );
}
