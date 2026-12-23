import {
  useEffect, useRef, useState, type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  DICE_SET_FIELD, diceSetNamed, SetPhoto, useDice, useThrowShown, type DiceSetId,
} from '@/features/dice';
import { t } from '@/shared/i18n';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { NotifyStatus } from '@/shared/types/status';
import { useDeeds } from './hooks/useDeeds';
import { useSecret, type Secret } from './hooks/useSecret';
import {
  dismissEarned, findEverySet, FINDS, FOUND_SETS, remember, useCollection, useEarnedSets,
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
  return (
    <GiftCard title={name}>
      <SetPhoto set={set} />
      <div role="status">
        <p>{t('diceFound')}</p>
        <h2>{name}</h2>
        {find && <p>{t(find.storyKey)}</p>}
      </div>
      <footer>
        <button type="button" onClick={onLater}>{t('diceLater')}</button>
        <button type="button" className="dice-gift-take" onClick={onTake}>{t('diceTake')}</button>
      </footer>
    </GiftCard>
  );
}

/** The whole collection at once, for who knew where to knock. */
function DiceBox({ secret, onTake, onClose }: { secret: Secret; onTake: (set: DiceSetId) => void; onClose: () => void }) {
  return (
    <GiftCard title={t('diceBox')} isBox>
      <div role="status">
        <h2>{t('diceBox')}</h2>
        <p>{t(secret === 'code' ? 'diceBoxCode' : 'diceBoxTaps')}</p>
      </div>
      <ul>
        {FOUND_SETS.map((set) => (
          <li key={set}>
            <button type="button" onClick={() => onTake(set)}>
              <SetPhoto set={set} />
              <b>{t(diceSetNamed(set).nameKey)}</b>
            </button>
          </li>
        ))}
      </ul>
      <footer><button type="button" onClick={onClose}>{t('closeDiceBox')}</button></footer>
    </GiftCard>
  );
}

/** Dice nobody was told about, once the table is clear: those just earned, or all of them for who knows a secret. */
export default function DiceGift({ notify }: { notify: NotifyStatus }) {
  useDeeds();
  const [set] = useEarnedSets();
  const { found } = useCollection();
  const { data, update } = useSheet();
  const { rolling } = useDice();
  const isThrowShown = useThrowShown();
  const [secret, setSecret] = useState<Secret | null>(null);
  useSecret((way) => {
    remember('box', fieldText(data.nom_personnage));
    if (found.length === FOUND_SETS.length) {
      notify(t('diceBoxEmpty'), 'info', { icon: 'star' });
      return;
    }
    findEverySet();
    setSecret(way);
  });

  if (rolling || isThrowShown) return null;
  if (secret) {
    const close = () => setSecret(null);
    return (
      <DiceBox
        secret={secret}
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
