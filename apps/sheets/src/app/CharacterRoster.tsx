import Icon from '@/shared/ui/common/Icon';
import { PixelAvatar } from '@/features/appearance';
import { t } from '@/shared/i18n';
import { DEFAULT_THEME } from '@/shared/sheet/defaults';
import { fieldText } from '@/shared/sheet/fieldText';
import type { CharacterEntry } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import Modal from '@/shared/ui/common/Modal';
import { characterDetail, characterName } from '@/shared/sheet/characterLabels';
import './CharacterRoster.css';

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
      className="bar-button"
      aria-label={activeId ? `${t('switchCharacter')} — ${characterName(data)}` : t('characterRoster')}
      title={activeId ? characterName(data) : t('characterRoster')}
      aria-expanded={isOpen}
      aria-controls="character-roster"
      onClick={onOpen}
    >
      <Icon name="character" />
      <span>{t('characterRoster')}</span>
    </button>
  );
}

export default function CharacterRoster({
  characters, activeId, draft, isOpen, onClose, onSelect, onCreate, onImport, onPaste, onDuplicate, onDelete,
}: CharacterRosterProps) {
  return (
    <Modal id="character-roster" isOpen={isOpen} onClose={onClose} title={t('characterRoster')} className="app-modal--roster" initialFocus=".roster-entry[aria-current]">
      {characters.length > 0 ? (
        <ul className="roster-list">
          {characters.map((entry) => {
            const active = entry.id === activeId;
            const sheet = active && draft ? draft : entry.data;
            const details = characterDetail(sheet);
            return (
              <li key={entry.id} data-theme={fieldText(sheet.theme) || DEFAULT_THEME} data-active={active || undefined}>
                <button type="button" className="roster-entry" aria-current={active || undefined} onClick={() => onSelect(entry.id)}>
                  <span aria-hidden="true"><PixelAvatar data={sheet} bust /></span>
                  <span className="roster-who">
                    <strong>{characterName(sheet)}</strong>
                    {details && <small>{details}</small>}
                  </span>
                  {active && <small className="roster-current">{t('activeCharacter')}</small>}
                </button>
                {active && (
                  <div className="roster-tools">
                    <button type="button" aria-label={t('duplicateCharacter')} onClick={onDuplicate}>{t('duplicateCharacterShort')}</button>
                    <button type="button" aria-label={t('deleteCharacter')} onClick={onDelete}>{t('deleteCharacterShort')}</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : <p className="empty">{t('emptyCharacters')}</p>}
      <footer className="app-modal-foot">
        <button type="button" className="secondary" aria-label={t('pasteCharacterJson')} onClick={onPaste}>{t('pasteCharacterJsonShort')}</button>
        <button type="button" className="secondary" aria-label={t('importCharacter')} onClick={onImport}>{t('importCharacterShort')}</button>
        <button type="button" className="primary" aria-label={t('newCharacter')} onClick={onCreate}>{t('newCharacterShort')}</button>
      </footer>
    </Modal>
  );
}
