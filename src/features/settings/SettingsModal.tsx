import Modal from '@/shared/ui/common/Modal';
import { useSheet } from '@/shared/sheet/SheetContext';
import {
  DEFAULT_TILE_LAYOUT,
  hiddenTiles,
  TILE_BY_ID,
  type TileGroup,
  type TileId,
  type TileLayout,
} from '@/shared/sheet/tileLayout';
import { DEFAULT_TEXTAREA_MODE } from '@/shared/sheet/model';
import { useTileLayout } from '@/shared/hooks/useTileLayout';
import { setLanguage, t, useLanguage } from '@/shared/i18n';
import type { Theme } from './data/themes';
import { THEMES } from './data/themes';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
}

const TILE_GROUPS: TileGroup[] = ['top', 'left', 'right', 'bottom'];
const GROUP_LABELS: Record<TileGroup, string> = {
  top: 'Au-dessus des colonnes',
  left: 'Colonne gauche',
  right: 'Colonne droite',
  bottom: 'Sous les colonnes',
};

function isTheme(value: string): value is Theme {
  return THEMES.some(({ value: theme }) => theme === value);
}

function isTileGroup(value: string): value is TileGroup {
  return TILE_GROUPS.some((group) => group === value);
}

function cloneDefaultLayout(): TileLayout {
  return {
    top: [...DEFAULT_TILE_LAYOUT.top],
    left: [...DEFAULT_TILE_LAYOUT.left],
    right: [...DEFAULT_TILE_LAYOUT.right],
    bottom: [...DEFAULT_TILE_LAYOUT.bottom],
  };
}

export default function SettingsModal({
  isOpen,
  onClose,
  theme,
  onThemeChange,
}: SettingsModalProps) {
  const { data, update, apply } = useSheet();
  const language = useLanguage();
  const layout = useTileLayout();
  const hidden = hiddenTiles(layout);

  const saveLayout = (nextLayout: TileLayout) => update('tile_layout', nextLayout);
  const move = (group: TileGroup, id: TileId, offset: -1 | 1) => {
    if (id === 'header') return;
    const index = layout[group].indexOf(id);
    const destination = index + offset;
    if (index < 0 || destination < 0 || destination >= layout[group].length) return;
    if (group === 'top' && destination === 0 && layout.top[0] === 'header') return;
    const nextGroup = [...layout[group]];
    nextGroup.splice(index, 1);
    nextGroup.splice(destination, 0, id);
    saveLayout({ ...layout, [group]: nextGroup });
  };
  const place = (id: TileId, destination: TileGroup) => {
    if (id === 'header' || (id === 'caracteristiques' && destination !== 'top' && destination !== 'bottom')) return;
    const source = TILE_GROUPS.find((group) => layout[group].includes(id));
    if (!source || source === destination) return;
    const index = layout[source].indexOf(id);
    const nextLayout: TileLayout = {
      top: layout.top.filter((tileId) => tileId !== id),
      left: layout.left.filter((tileId) => tileId !== id),
      right: layout.right.filter((tileId) => tileId !== id),
      bottom: layout.bottom.filter((tileId) => tileId !== id),
    };
    nextLayout[destination].splice(Math.min(index, nextLayout[destination].length), 0, id);
    saveLayout(nextLayout);
  };
  const remove = (group: TileGroup, id: TileId) => {
    if (id === 'header') return;
    saveLayout({ ...layout, [group]: layout[group].filter((tileId) => tileId !== id) });
  };
  const add = (id: TileId, group: TileGroup) => {
    if (id === 'header' || (id === 'caracteristiques' && group !== 'top' && group !== 'bottom')) return;
    saveLayout({ ...layout, [group]: [...layout[group], id] });
  };
  const resetConfiguration = () => apply((current) => ({
    ...current,
    tile_layout: cloneDefaultLayout(),
  }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('Paramètres de la fiche')}
      eyebrow={t('Chroniques')}
      closeLabel={t('Fermer les paramètres')}
      className="app-modal--settings"
    >
      <section className="settings-section" aria-labelledby="settings-language-title">
        <h3 id="settings-language-title">{t('Langue')}</h3>
        <label className="settings-theme-picker">
          <span>{t('Langue')}</span>
          <select value={language} onChange={(event) => setLanguage(event.target.value === 'en' ? 'en' : 'fr')}>
            <option value="fr">{t('Français')}</option>
            <option value="en">{t('English')}</option>
          </select>
        </label>
      </section>

      <section className="settings-section" aria-labelledby="settings-theme-title">
        <h3 id="settings-theme-title">{t('Thème')}</h3>
        <label className="settings-theme-picker">
          <span>{t('Apparence de la fiche')}</span>
          <select
            value={theme}
            onChange={(event) => {
              if (isTheme(event.target.value)) onThemeChange(event.target.value);
            }}
          >
            {THEMES.map(({ value, label }) => <option key={value} value={value}>{t(label)}</option>)}
          </select>
        </label>
      </section>

      <section className="settings-section" aria-labelledby="settings-textarea-title">
        <h3 id="settings-textarea-title">{t('Zones de texte')}</h3>
        <label className="settings-theme-picker">
          <span>{t('Mode d’affichage par défaut')}</span>
          <select
            value={data.textarea_mode === 'visual' ? 'visual' : DEFAULT_TEXTAREA_MODE}
            onChange={(event) => {
              if (event.target.value === 'edit' || event.target.value === 'visual') {
                update('textarea_mode', event.target.value);
              }
            }}
          >
            <option value="edit">{t('Édition')}</option>
            <option value="visual">{t('Visuel (Markdown)')}</option>
          </select>
        </label>
      </section>

      <section className="settings-section" aria-labelledby="settings-motion-title">
        <h3 id="settings-motion-title">{t('Accessibilité')}</h3>
        <label className="settings-motion-toggle">
          <input
            type="checkbox"
            checked={data.reduce_motion === 'true'}
            onChange={(event) => update('reduce_motion', event.target.checked ? 'true' : 'false')}
          />
          <span>{t('Réduire les animations')}</span>
        </label>
        <p className="settings-motion-description">{t('Raccourcit les animations et désactive le défilement fluide.')}</p>
      </section>

      <section className="settings-section" aria-labelledby="settings-compact-title">
        <h3 id="settings-compact-title">{t('Affichage compact')}</h3>
        <label className="settings-compact-toggle">
          <input
            type="checkbox"
            checked={data.compact_weapons === 'true'}
            onChange={(event) => update('compact_weapons', event.target.checked ? 'true' : 'false')}
          />
          <span>{t('Armes')}</span>
        </label>
        <label className="settings-compact-toggle">
          <input
            type="checkbox"
            checked={data.compact_spells === 'true'}
            onChange={(event) => update('compact_spells', event.target.checked ? 'true' : 'false')}
          />
          <span>{t('Sorts mineurs et sorts préparés')}</span>
        </label>
      </section>

      <section className="settings-section" aria-labelledby="settings-order-title">
        <div className="settings-section-heading">
          <div>
            <h3 id="settings-order-title">{t('Disposition des blocs')}</h3>
            <p>{t('Choisissez une largeur et un emplacement pour chaque bloc. Caractéristiques & compétences reste en pleine largeur pour garder les compétences lisibles. Utilisez les flèches pour changer l’ordre.')}</p>
            <p className="settings-responsive-note">{t('La disposition à deux colonnes s’applique uniquement aux grands écrans. Sur les petits écrans, la fiche s’affiche automatiquement sur une seule colonne.')}</p>
          </div>
          <button type="button" className="sheet-button settings-reset" onClick={resetConfiguration}>{t('Réinitialiser la configuration')}</button>
        </div>

        <div className="settings-layout-zones">
          {TILE_GROUPS.map((group) => (
            <section className={`settings-layout-zone settings-layout-zone-${group}`} key={group} aria-labelledby={`settings-zone-${group}`}>
              <h4 id={`settings-zone-${group}`}>{t(GROUP_LABELS[group])}</h4>
              <p className="settings-zone-hint">
                {group === 'top' || group === 'bottom'
                  ? 'Blocs pleine largeur'
                  : 'Blocs sur une colonne'}
              </p>
              <ol className="settings-tile-list" aria-label={t(GROUP_LABELS[group])}>
                {layout[group].map((id, index) => (
                  <li className={`settings-layout-block${id === 'header' ? ' settings-layout-block-fixed' : ''}`} key={id}>
                    <span className="settings-tile-name">
                      <strong>{String(index + 1).padStart(2, '0')}</strong>
                      {t(TILE_BY_ID[id].label)}
                      {id === 'caracteristiques' && <small className="settings-width-label">{t('2 colonnes uniquement')}</small>}
                    </span>
                    {id === 'header' ? (
                      <span className="settings-fixed-label">{t('Toujours en haut')}</span>
                    ) : (
                      <span className="settings-tile-actions">
                        <button type="button" aria-label={t(`Monter ${t(TILE_BY_ID[id].label)} dans ${t(GROUP_LABELS[group])}`)} disabled={index === 0 || (group === 'top' && index === 1 && layout.top[0] === 'header')} onClick={() => move(group, id, -1)}>{t('↑')}</button>
                        <button type="button" aria-label={t(`Descendre ${t(TILE_BY_ID[id].label)} dans ${t(GROUP_LABELS[group])}`)} disabled={index === layout[group].length - 1} onClick={() => move(group, id, 1)}>{t('↓')}</button>
                        <select
                          className="settings-placement-select"
                          aria-label={t(`Largeur et emplacement de ${t(TILE_BY_ID[id].label)}`)}
                          title={t("Changer la largeur et l'emplacement")}
                          value={group}
                          onChange={(event) => {
                            if (isTileGroup(event.target.value)) place(id, event.target.value);
                          }}
                        >
                          <optgroup label={t('Pleine largeur')}>
                            <option value="top">{t('2 colonnes · au-dessus')}</option>
                            <option value="bottom">{t('2 colonnes · en dessous')}</option>
                          </optgroup>
                          {id !== 'caracteristiques' && (
                          <optgroup label={t('Une colonne')}>
                            <option value="left">{t('1 colonne · gauche')}</option>
                            <option value="right">{t('1 colonne · droite')}</option>
                          </optgroup>
                          )}
                        </select>
                        <button type="button" className="settings-remove-tile" title={t(`Masquer ${t(TILE_BY_ID[id].label)}`)} aria-label={t(`Masquer ${t(TILE_BY_ID[id].label)}`)} onClick={() => remove(group, id)}>{t('−')}</button>
                      </span>
                    )}
                  </li>
                ))}
                {!layout[group].length && <li className="settings-layout-empty">{t('Aucun bloc affiché')}</li>}
              </ol>
            </section>
          ))}
        </div>

        <section className="settings-hidden-zone" aria-labelledby="settings-hidden-title">
          <div>
            <h4 id="settings-hidden-title">{t('Réserve de blocs masqués')}</h4>
            <p>{t('Choisissez la largeur et la position pour réafficher un bloc.')}</p>
          </div>
          {hidden.length ? (
            <ul className="settings-hidden-list">
              {hidden.map(({ id, label }) => (
                <li className="settings-hidden-block" key={id}>
                  <span className="settings-tile-name">
                    {label}
                    {id === 'caracteristiques' && <small className="settings-width-label">{t('2 colonnes uniquement')}</small>}
                  </span>
                  <span className={`settings-hidden-actions${id === 'caracteristiques' ? ' settings-hidden-actions-wide-only' : ''}`}>
                    <button type="button" className="settings-add-tile" title={t('Ajouter en pleine largeur au-dessus des colonnes')} aria-label={t(`Ajouter ${label} sur deux colonnes au-dessus`)} onClick={() => add(id, 'top')}>{t('2 col. ↑')}</button>
                    <button type="button" className="settings-add-tile" title={t('Ajouter en pleine largeur sous les colonnes')} aria-label={t(`Ajouter ${label} sur deux colonnes en dessous`)} onClick={() => add(id, 'bottom')}>{t('2 col. ↓')}</button>
                    {id !== 'caracteristiques' && (
                    <>
                      <button type="button" className="settings-add-tile" title={t('Ajouter sur une colonne à gauche')} aria-label={t(`Ajouter ${label} sur une colonne à gauche`)} onClick={() => add(id, 'left')}>{t('1 col. ←')}</button>
                      <button type="button" className="settings-add-tile" title={t('Ajouter sur une colonne à droite')} aria-label={t(`Ajouter ${label} sur une colonne à droite`)} onClick={() => add(id, 'right')}>{t('1 col. →')}</button>
                    </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="settings-layout-empty">{t('Tous les blocs sont affichés.')}</p>
          )}
        </section>
      </section>

      <footer className="settings-footer">
        <span>{t('Vos changements sont enregistrés automatiquement.')}</span>
        <button type="button" className="settings-done" onClick={onClose}>{t('Terminé')}</button>
      </footer>
    </Modal>
  );
}
