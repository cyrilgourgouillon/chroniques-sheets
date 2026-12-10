import { PixelAvatar } from '@/features/appearance';
import { t } from '@/shared/i18n';
import type { CharacterEntry } from '@/shared/sheet/model';
import Modal from '@/shared/ui/common/Modal';
import './CharacterRoster.css';
import type { SheetData } from '@/shared/sheet/types';

export const characterName = (data: SheetData) => data.nom_personnage?.trim() || t('unnamed');

interface RosterLauncherProps {
  activeId: string | null;
  data: SheetData;
  isOpen: boolean;
  onOpen: () => void;
}

interface CharacterRosterProps {
  characters: CharacterEntry[];
  activeId: string | null;
  draft: SheetData | null;
  isOpen: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onImport: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function RosterLauncher({
  activeId, data, isOpen, onOpen,
}: RosterLauncherProps) {
  return (
    <button
      type="button"
      id="roster-launcher"
      className="roster-launcher"
      aria-label={activeId ? `${t('switchCharacter')} — ${characterName(data)}` : t('characterRoster')}
      title={activeId ? characterName(data) : t('characterRoster')}
      aria-expanded={isOpen}
      aria-controls="character-roster"
      onClick={onOpen}
    >
      <span aria-hidden="true">👤</span>
      <span className="roster-launcher-name">{activeId ? characterName(data) : t('characterRoster')}</span>
    </button>
  );
}

export default function CharacterRoster({
  characters, activeId, draft, isOpen, onClose, onSelect, onCreate, onImport, onPaste, onDuplicate, onDelete,
}: CharacterRosterProps) {
  return (
    <Modal id="character-roster" isOpen={isOpen} onClose={onClose} title={t('characterRoster')} className="app-modal--roster">
      <div className="character-roster">
        {characters.length > 0 && (
          <ul className="roster-list">
            {characters.map((entry) => {
              const active = entry.id === activeId;
              const sheet = active && draft ? draft : entry.data;
              const details = [sheet.classe, sheet.niveau && t('rosterLevel', { level: sheet.niveau })]
                .filter(Boolean).join(' · ');
              return (
                <li key={entry.id}>
                  <button type="button" className="sheet-button roster-entry" aria-current={active || undefined} onClick={() => onSelect(entry.id)}>
                    <span className="roster-portrait" aria-hidden="true"><PixelAvatar data={sheet} /></span>
                    <span className="roster-entry-identity">
                      <strong>{characterName(sheet)}</strong>
                      {details && <small>{details}</small>}
                    </span>
                    {active ? (
                      <small className="roster-current">
                        <span aria-hidden="true">✓</span>
                        {t('activeCharacter')}
                      </small>
                    ) : <span className="roster-entry-arrow" aria-hidden="true">›</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {!characters.length && <p className="roster-empty-message">{t('emptyCharacters')}</p>}
        <div className="roster-footer">
          <div className="roster-primary-actions">
            <button type="button" className="sheet-button roster-create" aria-label={t('newCharacter')} onClick={onCreate}>
              <span aria-hidden="true">＋</span>
              {t('newCharacterShort')}
            </button>
            <button type="button" className="sheet-button" aria-label={t('importCharacter')} onClick={onImport}>
              <span aria-hidden="true">↑</span>
              {t('importCharacterShort')}
            </button>
            <button type="button" className="sheet-button" aria-label={t('pasteCharacterJson')} onClick={onPaste}>
              <span aria-hidden="true">{'{}'}</span>
              {t('pasteCharacterJsonShort')}
            </button>
          </div>
          {activeId && (
            <div className="roster-secondary-actions">
              <button type="button" className="sheet-button" aria-label={t('duplicateCharacter')} onClick={onDuplicate}>{t('duplicateCharacterShort')}</button>
              <button type="button" className="sheet-button roster-delete" aria-label={t('deleteCharacter')} onClick={onDelete}>{t('deleteCharacterShort')}</button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
