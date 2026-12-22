import {
  useEffect, useRef, useState, type CSSProperties,
} from 'react';
import { useGlide } from '@/shared/hooks/useGlide';
import { useTileLayout } from '@/shared/hooks/useTileLayout';
import { t, type TranslationKey } from '@/shared/i18n';
import { sectionLabelKey } from '@/shared/sheet/sections';
import { useSheet } from '@/shared/sheet/SheetContext';
import { DEFAULT_TILE_LAYOUT, orderedTiles } from '@/shared/sheet/tileLayout';
import Icon from '@/shared/ui/common/Icon';
import Modal from '@/shared/ui/common/Modal';
import LayoutTile from './LayoutTile';
import {
  COLUMN_SIDES, hiddenBlocks, hideBlock, layoutOfColumns, nudgeBlock, placeBlock,
  type ColumnBlock, type ColumnSide, type Direction, type FixedParts, type PageColumns,
} from './model/pageColumns';
import { useTileDrag } from './useTileDrag';

const SIDE_LABELS: Record<ColumnSide, TranslationKey> = { left: 'leftColumn', right: 'rightColumn' };

/** A small page to arrange like the real one: what is dropped here moves on the sheet at once. */
export default function LayoutModal({ isOpen, onClose, columns: saved }: { isOpen: boolean; onClose: () => void; columns: PageColumns }) {
  const { update } = useSheet();
  const shownTiles = orderedTiles(useTileLayout());
  const fixed: FixedParts = { checks: shownTiles.includes('caracteristiques'), coins: shownTiles.includes('pieces') };
  const [selected, setSelected] = useState<ColumnBlock | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const board = useRef<HTMLDivElement>(null);
  /** What to focus once the block is in its new place: changing column gives it a new element. */
  const focusAfterMove = useRef<string | null>(null);

  const save = (next: PageColumns, moved: ColumnBlock) => {
    if (next !== saved) update('tile_layout', layoutOfColumns(next, fixed));
    const panel = t(sectionLabelKey(moved));
    const side = COLUMN_SIDES.find((name) => next[name].includes(moved));
    setAnnouncement(side
      ? t('panelMoved', {
        panel, group: t(SIDE_LABELS[side]), position: next[side].indexOf(moved) + 1, count: next[side].length,
      })
      : t('panelHidden', { panel }));
  };
  const setFixed = (parts: Partial<FixedParts>) => update('tile_layout', layoutOfColumns(saved, { ...fixed, ...parts }));
  const { drag, start } = useTileDrag({ board, columns: saved, onDrop: save });
  const columns = drag?.preview ?? saved;
  const hidden = hiddenBlocks(columns);
  useGlide(board, `${JSON.stringify(columns)}${selected ?? ''}`);

  useEffect(() => {
    const target = focusAfterMove.current;
    focusAfterMove.current = null;
    if (!target) return;
    const elements = [...(board.current?.querySelectorAll<HTMLButtonElement>(target) ?? [])];
    elements.find((element) => !element.disabled)?.focus();
  }, [saved]);

  const nudge = (id: ColumnBlock) => (direction: Direction, from: 'grip' | Direction) => {
    const next = nudgeBlock(saved, id, direction);
    if (next === saved) return;
    focusAfterMove.current = from === 'grip' ? `[data-tile="${id}"] [data-grip]` : `[data-tile="${id}"] [data-step="${from}"], [data-tile="${id}"] [data-step]`;
    save(next, id);
  };
  const show = (id: ColumnBlock) => {
    const side = saved.left.length <= saved.right.length ? 'left' : 'right';
    return placeBlock(saved, id, side, saved[side].length);
  };
  const renderTile = (id: ColumnBlock, shown: boolean) => (
    <LayoutTile
      key={id}
      id={id}
      columns={saved}
      shown={shown}
      selected={selected === id && !drag}
      dragged={drag?.id === id}
      onSelect={() => setSelected((current) => (current === id ? null : id))}
      onNudge={nudge(id)}
      onToggle={() => save(shown ? hideBlock(saved, id) : show(id), id)}
      onPointerDown={start(id)}
    />
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('arrangePanels')} closeLabel={t('closeLayout')} className="app-modal--layout">
      {isOpen && (
        <div className="layout-editor" ref={board} data-dragging={drag ? true : undefined}>
          <p className="hint">{t('arrangePanelsHelp')}</p>
          <p id="layout-keyboard-hint" hidden>{t('layoutKeyboardHint')}</p>
          <div className="layout-page">
            {COLUMN_SIDES.map((side) => (
              <section key={side} className="layout-zone" data-zone={side} aria-label={t(SIDE_LABELS[side])}>
                <h3>{t(SIDE_LABELS[side])}</h3>
                <ol>{columns[side].map((id) => renderTile(id, true))}</ol>
                {!columns[side].length && <p className="layout-empty">{t('dropPanelHere')}</p>}
              </section>
            ))}
          </div>
          <section className="layout-zone layout-hidden" data-zone="hidden" aria-label={t('hiddenPanels')}>
            <h3>{t('hiddenPanels')}</h3>
            <ul>{hidden.map((id) => renderTile(id, false))}</ul>
            {!hidden.length && <p className="layout-empty">{t('allPanelsAreShown')}</p>}
          </section>
          <fieldset className="layout-fixed">
            <legend>{t('fixedParts')}</legend>
            <label>
              <input type="checkbox" checked={fixed.checks} onChange={(event) => setFixed({ checks: event.target.checked })} />
              {t('abilityScoresSkills')}
            </label>
            <label>
              <input type="checkbox" checked={fixed.coins} onChange={(event) => setFixed({ coins: event.target.checked })} />
              {t('coinsInBag')}
            </label>
          </fieldset>
          <footer className="app-modal-foot">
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
            <button type="button" className="primary" onClick={onClose}>{t('done')}</button>
          </footer>
          <p role="status" className="visually-hidden">{announcement}</p>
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
