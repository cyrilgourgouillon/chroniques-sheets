import {
  useEffect, useRef, useState, type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  DICE_SET_FIELD, diceSetNamed, SetPhoto, useDice, useThrowShown, type DiceSetId,
} from '@/features/dice';
import { t } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import { themeFoundWith } from '@/shared/theme';
import type { NotifyStatus } from '@/shared/types/status';
import { useDeeds } from './hooks/useDeeds';
import { useKnocks } from './hooks/useKnocks';
import {
  dismissEarned, findEverySet, FINDS, GIVEN_SETS, RAREST_SET, remember, useCollection, useEarnedSets,
} from './model';

/** Over the page, even over a panel. */
function GiftCard({ title, isBox = false, children }: { title: string; isBox?: boolean; children: ReactNode }) {
  const card = useRef<HTMLElement>(null);
  useEffect(() => card.current?.showPopover?.(), []);
  return createPortal(
    <section ref={card} className="dice-gift" data-box={isBox || undefined} popover="manual" aria-label={title}>{children}</section>,
    document.body,
  );
}

function FoundSet({ set, onTake, onLater }: { set: DiceSetId; onTake: () => void; onLater: () => void }) {
  const name = t(diceSetNamed(set).nameKey);
  const find = FINDS.find((candidate) => candidate.set === set);
  const theme = themeFoundWith(set);
  return (
    <GiftCard title={name}>
      <SetPhoto set={set} />
      <div role="status">
        <p>{t('diceFound')}</p>
        <h2>{name}</h2>
        {find && <p>{t(find.storyKey)}</p>}
        {theme && <p className="dice-gift-theme">{t('themeFound', { theme: t(theme.labelKey) })}</p>}
      </div>
      <footer>
        <button type="button" onClick={onLater}>{t('diceLater')}</button>
        <button type="button" className="dice-gift-take" onClick={onTake}>{t('diceTake')}</button>
      </footer>
    </GiftCard>
  );
}

/** The dice sets at once, for who knew where to knock. One place is empty, unless somebody has filled it. */
function DiceBox({ onTake, onClose }: { onTake: (set: DiceSetId) => void; onClose: () => void }) {
  const { found } = useCollection();
  return (
    <GiftCard title={t('diceBox')} isBox>
      <div role="status">
        <h2>{t('diceBox')}</h2>
        <p>{t('diceBoxTaps')}</p>
      </div>
      <ul>
        {(found.includes(RAREST_SET) ? [...GIVEN_SETS, RAREST_SET] : GIVEN_SETS).map((set) => (
          <li key={set}>
            <button type="button" onClick={() => onTake(set)}>
              <SetPhoto set={set} />
              <b>{t(diceSetNamed(set).nameKey)}</b>
            </button>
          </li>
        ))}
        {!found.includes(RAREST_SET) && (
          <li className="dice-gift-missing">
            <i aria-hidden="true">?</i>
            <b>{t('diceBoxMissing')}</b>
          </li>
        )}
      </ul>
      <footer><button type="button" onClick={onClose}>{t('closeDiceBox')}</button></footer>
    </GiftCard>
  );
}

/** Dice nobody was told about, once the table is clear: those just earned, or all of them for who insists. */
export default function DiceGift({ characterId, notify }: { characterId: string; notify: NotifyStatus }) {
  useDeeds(characterId);
  const { plainSheet } = usePreferences();
  return plainSheet ? null : <Gifts notify={notify} />;
}

function Gifts({ notify }: { notify: NotifyStatus }) {
  const [set] = useEarnedSets();
  const { found } = useCollection();
  const { data, update } = useSheet();
  const { rolling } = useDice();
  const isThrowShown = useThrowShown();
  const [isBoxOpen, setIsBoxOpen] = useState(false);
  useKnocks(() => {
    remember('box', fieldText(data.nom_personnage));
    if (GIVEN_SETS.every((given) => found.includes(given))) {
      notify(t('diceBoxEmpty'), 'info', { icon: 'star' });
      return;
    }
    findEverySet();
    setIsBoxOpen(true);
  });

  if (rolling || isThrowShown) return null;
  if (isBoxOpen) {
    const close = () => setIsBoxOpen(false);
    return (
      <DiceBox
        onTake={(taken) => {
          update(DICE_SET_FIELD, taken);
          close();
        }}
        onClose={close}
      />
    );
  }
  return set ? (
    <FoundSet
      key={set}
      set={set}
      onTake={() => {
        update(DICE_SET_FIELD, set);
        dismissEarned();
      }}
      onLater={dismissEarned}
    />
  ) : null;
}
