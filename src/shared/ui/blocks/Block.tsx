import type { ReactNode } from 'react';
import { t } from '@/shared/i18n';
import { sectionAnchor, type Chapter } from '@/shared/sheet/sections';
import type { TileId } from '@/shared/sheet/tileLayout';
import Icon, { type IconName } from '@/shared/ui/common/Icon';

interface BlockProps {
  title: string;
  id: TileId | 'competences' | 'sous_la_main';
  /** On a phone, the page of the sheet it belongs to. */
  chapter: Chapter;
  aside?: ReactNode;
  addLabel?: string;
  onAdd?: () => void;
  onEdit?: () => void;
  /** Offered as soon as there is something to put in order. */
  onOrder?: () => void;
  className?: string;
  children: ReactNode;
}

/** One word, since the title says of what. A phone only has room for its icon. */
function Tool({
  icon, label, name, onClick,
}: { icon: IconName; label: string; name?: string; onClick: () => void }) {
  return (
    <button type="button" className="quiet" aria-label={name} title={name} onClick={onClick}>
      <Icon name={icon} />
      <span>{label}</span>
    </button>
  );
}

/** One pale block of the sheet: a title, what can be done to the whole of it, and its content. */
export default function Block({
  title, id, chapter, aside, addLabel, onAdd, onEdit, onOrder, className = '', children,
}: BlockProps) {
  const anchor = sectionAnchor(id);
  return (
    <section className={`block ${className}`.trim()} id={anchor} data-chapter={chapter} aria-labelledby={`${anchor}-title`} tabIndex={-1}>
      <header className="block-head">
        <h2 id={`${anchor}-title`}>{title}</h2>
        {aside && <div className="block-aside">{aside}</div>}
        {(onOrder || onEdit || onAdd) && (
          <div className="block-tools">
            {onOrder && <Tool icon="order" label={t('orderRows')} name={t('orderRowsOf', { title })} onClick={onOrder} />}
            {onEdit && <button type="button" className="quiet" aria-label={t('editNamed', { name: title })} onClick={onEdit}>{t('modify')}</button>}
            {onAdd && <Tool icon="add" label={t('add')} name={addLabel} onClick={onAdd} />}
          </div>
        )}
      </header>
      {children}
    </section>
  );
}
