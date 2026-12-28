import { readyRollExpressions, RollChip } from '@/features/dice';
import { Moth, Whelp } from '@/features/surprises';
import { t } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import { purseValue, readPurse } from '@/shared/sheet/currency';
import { useEditing } from '@/shared/sheet/editing';
import { fieldText } from '@/shared/sheet/fieldText';
import { inventoryQuantity, isItemInCombat, withStockChanged } from '@/shared/sheet/model';
import { filledRows, rowTitleField, type NamedRow } from '@/shared/sheet/rowLists';
import { useSheet } from '@/shared/sheet/SheetContext';
import { INVENTORY } from '@/shared/sheet/sheetLists';
import Block from '@/shared/ui/blocks/Block';
import { Prose } from '@/shared/ui/blocks/Card';
import { attunementLimit } from './model/attunement';
import { COINS_SHOWN, purseWorth } from './model/purseText';

function ItemRow({ row, title }: NamedRow) {
  const { data, apply } = useSheet();
  const { edit } = useEditing();
  const quantity = inventoryQuantity(data, row);
  const name = title || t('untitled');
  return (
    <li className="item" data-none={!quantity || undefined}>
      <button type="button" className="item-name" data-field={rowTitleField('inventaire', row)} title={t('modify')} onClick={() => edit({ kind: 'row', list: 'inventaire', row })}>
        <strong>{name}</strong>
      </button>
      <div className="item-tools">
        {readyRollExpressions(data, INVENTORY.field(row, 'jets')).map((item, index) => <RollChip key={index} roll={item} owner={name} />)}
        <span className="stock">
          <button type="button" className="step" disabled={!quantity} aria-label={t('decreaseQuantity', { name })} onClick={() => apply((current) => withStockChanged(current, row, -1))}>−</button>
          <b>{quantity}</b>
          <button type="button" className="step" aria-label={t('increaseQuantity', { name })} onClick={() => apply((current) => withStockChanged(current, row, 1))}>+</button>
        </span>
      </div>
    </li>
  );
}

/** On a phone, what serves in a fight is recalled next to the attacks. */
export function HandyItems() {
  const { data } = useSheet();
  const items = filledRows(data, 'inventaire').filter(({ row }) => isItemInCombat(data, row));
  if (!items.length) return null;
  return (
    <Block title={t('atHand')} id="sous_la_main" chapter="combat" className="phone-only">
      <div className="block-paper"><ul>{items.map((item) => <ItemRow key={item.row} {...item} />)}</ul></div>
    </Block>
  );
}

function Purse() {
  const { data } = useSheet();
  const { edit } = useEditing();
  const { plainSheet } = usePreferences();
  const purse = readPurse(data);
  // Gold alone already says what it is worth.
  const isMixed = purseValue(purse) !== purseValue({
    ...purse, pp: 0, pe: 0, pa: 0, pc: 0,
  });
  return (
    <div className="purse">
      <button type="button" className="coins" aria-label={t('editCoins', { coins: COINS_SHOWN.map((coin) => `${purse[coin]} ${t(coin)}`).join(', ') })} onClick={() => edit({ kind: 'coins' })}>
        {COINS_SHOWN.map((coin) => (
          <span key={coin} data-coin={coin} data-none={!purse[coin] || undefined}>
            <b>{purse[coin]}</b>
            {t(coin).toLowerCase()}
          </span>
        ))}
        {isMixed && <small>{t('worthNamed', { worth: purseWorth(purse).toLowerCase() })}</small>}
      </button>
      {!plainSheet && (
        <>
          <Moth coins={purseValue(purse)} who={fieldText(data.nom_personnage)} />
          <Whelp coins={purseValue(purse)} who={fieldText(data.nom_personnage)} />
        </>
      )}
    </div>
  );
}

export default function Bag({ coins }: { coins: boolean }) {
  const { data } = useSheet();
  const { edit, add } = useEditing();
  const items = filledRows(data, 'inventaire');
  const linked = filledRows(data, 'liens_magiques');
  const limit = attunementLimit(data);
  const notes = fieldText(data.equipement);
  // What serves in a fight comes first.
  const sorted = [...items].sort((one, other) => Number(isItemInCombat(data, other.row)) - Number(isItemInCombat(data, one.row)));
  return (
    <Block
      title={t('bag')}
      id="equipement"
      chapter="sac"
      addLabel={t('addItem')}
      onAdd={() => add('inventaire')}
      onOrder={items.length > 1 ? () => edit({ kind: 'order', list: 'inventaire' }) : undefined}
    >
      <div className="block-paper">
        {coins && <Purse />}
        {sorted.length > 0 ? <ul>{sorted.map((item) => <ItemRow key={item.row} {...item} />)}</ul> : <p className="empty">{t('emptyBag')}</p>}
        <div className="links">
          <h3>
            {t('magicItems')}
            {linked.length > 0 && <small data-over={linked.length > limit || undefined} title={t('attunementHint', { limit })}>{`${linked.length} / ${limit}`}</small>}
          </h3>
          <ul>
            {linked.map(({ row, title }) => (
              <li key={row}><button type="button" data-field={rowTitleField('liens_magiques', row)} onClick={() => edit({ kind: 'row', list: 'liens_magiques', row })}>{title}</button></li>
            ))}
            <li><button type="button" className="quiet" onClick={() => add('liens_magiques')}>{t('addMagicItem')}</button></li>
          </ul>
        </div>
        <div className="bag-notes">
          {notes.trim() && <Prose value={notes} />}
          <button type="button" className="quiet" onClick={() => edit({ kind: 'bagNotes' })}>{t(notes.trim() ? 'editBagNotes' : 'addBagNotes')}</button>
        </div>
      </div>
    </Block>
  );
}
