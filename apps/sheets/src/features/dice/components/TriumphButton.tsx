import { useState } from 'react';
import { t } from '@/shared/i18n';
import { diceSetNamed, type DiceSetId } from '@chroniques/dice-3d';
import { DieShape } from '@chroniques/dice-react';
import ShownThrow from './ShownThrow';

/** Natural 20s are rare, and so are natural 1s: these can be seen as often as one likes, and so can one of each die. `set` may be drawn at each time. */
export default function TriumphButton({ set }: { set: DiceSetId | (() => DiceSetId) }) {
  const [shown, setShown] = useState<{ natural: 1 | 20 | null; set: DiceSetId } | null>(null);
  const show = (natural: 1 | 20 | null) => setShown({ natural, set: typeof set === 'function' ? set() : set });
  return (
    <div className="triumph-buttons">
      <button type="button" className="triumph-button" onClick={() => show(20)}>
        <DieShape sides={20} facets />
        {t('seeTriumph')}
      </button>
      <button type="button" className="triumph-button triumph-button--failure" onClick={() => show(1)}>
        <DieShape sides={20} facets />
        {t('seeDisaster')}
      </button>
      <button type="button" className="triumph-button triumph-button--whole" onClick={() => show(null)}>
        <DieShape sides={12} />
        {t('seeWholeSet')}
      </button>
      {shown && <ShownThrow set={shown.set} natural={shown.natural} title={t('triumphTrial', { name: t(diceSetNamed(shown.set).nameKey) })} onEnd={() => setShown(null)} />}
    </div>
  );
}
