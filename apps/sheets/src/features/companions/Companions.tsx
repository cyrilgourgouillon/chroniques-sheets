import { useMemo, useState } from 'react';
import {
  PartyScene, PixelAvatar, type PlaceName, type Toast,
} from '@/features/appearance';
import { useCat } from '@/features/collection';
import { t } from '@/shared/i18n';
import { characterDetail } from '@/shared/sheet/characterLabels';
import {
  isKnown, isSamePortrait, MAX_COMPANIONS, nameOf, readCompanions, withCompanion, withoutCompanion,
} from '@/shared/sheet/companions';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { SheetData } from '@/shared/sheet/types';
import type { NotifyStatus } from '@/shared/types/status';
import Icon from '@/shared/ui/common/Icon';
import Modal from '@/shared/ui/common/Modal';
import InviteForm from './InviteForm';
import { portraitCode } from './model/invitation';
import PartyPhoto from './PartyPhoto';
import { useCompanions } from './useCompanions';
import { usePlace } from './usePlace';
import './Companions.css';

interface CompanionsProps {
  isOpen: boolean;
  /** Starts with everybody posing. */
  isPhoto?: boolean;
  onClose: () => void;
  /** The other characters of this device: they can sit at the table too. */
  others: readonly SheetData[];
  notify: NotifyStatus;
}

/** Where nobody holds a mug. */
const ARMED_PLACES: readonly PlaceName[] = ['dungeon', 'peak'];
/** On a phone, the list of the apps that can send a text. Elsewhere, the clipboard is quicker. */
const canSend = () => typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches;

function Companion({ sheet, onRemove }: { sheet: SheetData; onRemove: () => void }) {
  const [isLeaving, setIsLeaving] = useState(false);
  const [name, detail] = [nameOf(sheet), characterDetail(sheet)];
  if (isLeaving) {
    return (
      <li className="companion" data-leaving role="alert">
        <span className="companion-who"><strong>{t('companionLeaves', { name })}</strong></span>
        <button type="button" className="danger" onClick={onRemove}>{t('companionGoes')}</button>
        <button type="button" className="quiet" onClick={() => setIsLeaving(false)}>{t('companionStays')}</button>
      </li>
    );
  }
  return (
    <li className="companion">
      <span aria-hidden="true"><PixelAvatar data={sheet} bust /></span>
      <span className="companion-who">
        <strong title={[name, detail].filter(Boolean).join(', ')}>{name}</strong>
        {detail && <small>{detail}</small>}
      </span>
      <button type="button" className="companion-remove" aria-label={t('removeCompanion', { name })} title={t('removeCompanion', { name })} onClick={() => setIsLeaving(true)}><Icon name="close" /></button>
    </li>
  );
}

function Table({ others, notify, isPhoto = false }: Pick<CompanionsProps, 'others' | 'notify' | 'isPhoto'>) {
  const { data, apply } = useSheet();
  const companions = useCompanions();
  const cat = useCat();
  const place = usePlace();
  const [isInviting, setIsInviting] = useState(false);
  const [guest, setGuest] = useState<SheetData | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  /** The portrait, when the browser would not take it: the player copies it by hand. */
  const [code, setCode] = useState<string | null>(null);
  const [isPosing, setIsPosing] = useState(isPhoto && companions.length > 0);
  const isNamed = nameOf(data) !== '';
  const isFull = companions.length >= MAX_COMPANIONS;

  // Whoever is at the door is already seen at the table.
  const people = useMemo(() => [data, ...(guest ? readCompanions(withCompanion(data, guest)) : companions)], [data, guest, companions]);
  const raise = (who: Toast['who']) => setToast((last) => ({ who, id: (last?.id ?? 0) + 1 }));
  const invite = () => {
    setCode(null);
    setIsInviting(true);
  };
  const leaveDoor = () => {
    setGuest(null);
    setIsInviting(false);
  };
  const seat = () => {
    if (!guest) return;
    notify(t(isKnown(data, guest) ? 'companionUpdated' : 'companionJoined', { name: nameOf(guest) }), 'success');
    apply((sheet) => withCompanion(sheet, guest));
    leaveDoor();
    raise('all');
  };
  const share = async () => {
    const text = portraitCode(data);
    try {
      if (canSend()) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        notify(t('portraitCopied'), 'success');
      }
    } catch (error) {
      // The player closed the list of what they can share with: nothing went wrong.
      if (!(error instanceof DOMException && error.name === 'AbortError')) setCode(text);
    }
  };

  if (isPosing) return <PartyPhoto people={people} place={place} cat={cat} notify={notify} onClose={() => setIsPosing(false)} />;
  return (
    <div className="companions">
      <PartyScene people={people} place={place} cat={cat} toast={toast} onToast={raise} onInvite={isInviting ? undefined : invite} />
      <div className="companions-side">
        {isInviting ? (
          <InviteForm
            guest={guest}
            others={others.filter((other) => nameOf(other) && !isKnown(data, other) && !isSamePortrait(other, data)).slice(0, MAX_COMPANIONS)}
            onGuest={setGuest}
            onInvite={seat}
            onCancel={leaveDoor}
          />
        ) : (
          <>
            {companions.length > 0 ? (
              <ul className="companions-list" aria-label={t('openCompanions')}>
                {companions.map((companion, index) => (
                  <Companion
                    key={nameOf(companion)}
                    sheet={companion}
                    onRemove={() => {
                      apply((sheet) => withoutCompanion(sheet, index));
                      notify(t('companionLeft', { name: nameOf(companion) }), 'info');
                    }}
                  />
                ))}
              </ul>
            ) : <p className="companions-alone">{t('companionsAlone')}</p>}
            <div className="companions-acts">
              <button type="button" className="primary" disabled={isFull} onClick={invite}>{t(isFull ? 'companionsFull' : 'inviteCompanion')}</button>
              <button type="button" className="secondary" disabled={!isNamed} onClick={share}>{t('sharePortrait')}</button>
              <button type="button" className="secondary companions-cheer" onClick={() => raise('all')}>{t(ARMED_PLACES.includes(place) ? 'cheerTogether' : 'toastTogether')}</button>
              {companions.length > 0 && <button type="button" className="secondary" onClick={() => setIsPosing(true)}>{t('partyPhoto')}</button>}
            </div>
            {code ? (
              <label className="companions-code">
                <span>{t('portraitToCopy')}</span>
                <textarea rows={2} readOnly value={code} onFocus={(event) => event.target.select()} />
              </label>
            ) : <p className="hint">{t(isNamed ? 'sharePortraitHint' : 'sharePortraitNameless')}</p>}
          </>
        )}
      </div>
    </div>
  );
}

/** The friends of the table, around the same one as the character. */
export default function Companions({
  isOpen, onClose, others, notify, isPhoto,
}: CompanionsProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('companions')} className="app-modal--companions">
      {/* Mounted with the window: the scene only lives while it is seen. */}
      {isOpen && <Table others={others} notify={notify} isPhoto={isPhoto} />}
    </Modal>
  );
}
