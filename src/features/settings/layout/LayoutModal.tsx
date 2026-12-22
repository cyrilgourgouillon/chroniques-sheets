import {
  useEffect, useRef, useState, type CSSProperties,
} from 'react';
import { useGlide } from '@/shared/hooks/useGlide';
import { useTileLayout } from '@/shared/hooks/useTileLayout';
import { t, type TranslationKey } from '@/shared/i18n';
import {
  foldField, SECTIONS, sectionLabelKey, withSectionsFolded,
} from '@/shared/sheet/sections';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  DEFAULT_TILE_LAYOUT, hiddenTiles, hideTile, nudgeTile, orderedTiles, showTile, TILE_GROUPS, tileGroupOf,
  type TileDirection, type TileGroup, type TileId, type TileLayout,
} from '@/shared/sheet/tileLayout';
import Icon from '@/shared/ui/common/Icon';
import Modal from '@/shared/ui/common/Modal';
import LayoutTile from './LayoutTile';
import { useTileDrag } from './useTileDrag';

const GROUP_LABELS: Record<TileGroup, TranslationKey> = {
  top: 'aboveColumns', left: 'leftColumn', right: 'rightColumn', bottom: 'belowColumns',
};

/** A small page to arrange like the real one: what is dropped here moves on the sheet at once. */
export default function LayoutModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { data, update, apply } = useSheet();
  const saved = useTileLayout();
  const [selected, setSelected] = useState<TileId | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const board = useRef<HTMLDivElement>(null);
  /** What to focus once the block is in its new place: changing part gives it a new element. */
  const focusAfterMove = useRef<string | null>(null);

  const save = (layout: TileLayout, moved: TileId) => {
    if (layout !== saved) update('tile_layout', layout);
    const panel = t(sectionLabelKey(moved));
    const group = tileGroupOf(layout, moved);
    setAnnouncement(group
      ? t('panelMoved', {
        panel, group: t(GROUP_LABELS[group]), position: layout[group].indexOf(moved) + 1, count: layout[group].length,
      })
      : t('panelHidden', { panel }));
  };
  const { drag, start } = useTileDrag({
    board, layout: saved, onDrop: save,
  });
  const layout = drag?.preview ?? saved;
  const hidden = hiddenTiles(layout).map(({ id }) => id);
  useGlide(board, `${JSON.stringify(layout)}${selected ?? ''}`);

  useEffect(() => {
    const target = focusAfterMove.current;
    focusAfterMove.current = null;
    if (!target) return;
    const elements = [...(board.current?.querySelectorAll<HTMLButtonElement>(target) ?? [])];
    elements.find((element) => !element.disabled)?.focus();
  }, [saved]);

  const nudge = (id: TileId) => (direction: TileDirection, from: 'grip' | TileDirection) => {
    const next = nudgeTile(saved, id, direction);
    if (next === saved) return;
    focusAfterMove.current = from === 'grip' ? `[data-tile="${id}"] [data-grip]` : `[data-tile="${id}"] [data-step="${from}"], [data-tile="${id}"] [data-step]`;
    save(next, id);
  };
  const renderTile = (id: TileId, shown: boolean) => (
    <LayoutTile
      key={id}
      id={id}
      layout={saved}
      shown={shown}
      selected={selected === id && !drag}
      dragged={drag?.id === id}
      onSelect={() => setSelected((current) => (current === id ? null : id))}
      onNudge={nudge(id)}
      onToggle={() => save(shown ? hideTile(saved, id) : showTile(saved, id), id)}
      onPointerDown={start(id)}
    />
  );

  const visible = orderedTiles(saved);
  const foldable = SECTIONS.filter(({ id, foldable: canFold }) => canFold !== false && visible.includes(id));
  const foldedCount = foldable.filter(({ id }) => data[foldField(id)] === 'true').length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('arrangePanels')}
      closeLabel={t('closeLayout')}
      className="app-modal--layout"
    >
      {isOpen && (
        <div className="layout-editor" ref={board} data-dragging={drag ? true : undefined}>
          <p className="layout-help">{t('arrangePanelsHelp')}</p>
          <p id="layout-keyboard-hint" hidden>{t('layoutKeyboardHint')}</p>
          <div className="layout-page">
            {TILE_GROUPS.map((group) => (
              <section key={group} className="layout-zone" data-zone={group} data-refused={drag?.refusedBy === group || undefined} aria-label={t(GROUP_LABELS[group])}>
                <h3>{t(GROUP_LABELS[group])}</h3>
                <ol>{layout[group].map((id) => renderTile(id, true))}</ol>
                {!layout[group].length && <p className="layout-empty">{t('dropPanelHere')}</p>}
                {drag?.refusedBy === group && <p className="layout-refusal">{t('panelNeedsFullWidth')}</p>}
              </section>
            ))}
          </div>
          <section className="layout-zone layout-hidden" data-zone="hidden" aria-label={t('hiddenPanels')}>
            <h3>{t('hiddenPanels')}</h3>
            <ul>{hidden.map((id) => renderTile(id, false))}</ul>
            {!hidden.length && <p className="layout-empty">{t('allPanelsAreShown')}</p>}
          </section>
          <div className="layout-folds" role="group" aria-label={t('sectionOrganization')}>
            <button type="button" className="sheet-button" disabled={foldedCount === foldable.length} onClick={() => apply((current) => withSectionsFolded(current, visible, true))}>
              {t('collapseAll')}
            </button>
            <button type="button" className="sheet-button" disabled={foldedCount === 0} onClick={() => apply((current) => withSectionsFolded(current, visible, false))}>
              {t('expandAll')}
            </button>
          </div>
          <footer className="layout-footer">
            <button
              type="button"
              className="sheet-button layout-reset"
              onClick={() => {
                update('tile_layout', structuredClone(DEFAULT_TILE_LAYOUT));
                setAnnouncement(t('layoutWasReset'));
              }}
            >
              <Icon name="undo" />
              {t('resetLayout')}
            </button>
            <button type="button" className="sheet-button layout-done" onClick={onClose}>{t('done')}</button>
          </footer>
          <p role="status" className="layout-announcement">{announcement}</p>
          {drag && (
            <div className="layout-ghost" style={{ width: drag.width, translate: `${drag.x}px ${drag.y}px` } as CSSProperties} aria-hidden="true">
              <Icon name="grip" />
              <Icon name={drag.id} />
              {t(sectionLabelKey(drag.id))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
