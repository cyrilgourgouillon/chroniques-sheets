import { useId, useRef, useState } from 'react';
import { PixelAvatar } from '@/features/appearance';
import { t, type TranslationKey } from '@/shared/i18n';
import { characterDetail } from '@/shared/sheet/characterLabels';
import { introduced, isKnown, nameOf } from '@/shared/sheet/companions';
import { useSheet } from '@/shared/sheet/SheetContext';
import type { SheetData } from '@/shared/sheet/types';
import { readInvitation, type Refusal } from './model/invitation';

interface InviteFormProps {
  /** Who stands at the door, once what was pasted could be read. */
  guest: SheetData | null;
  /** The other characters of this device, not yet at the table. */
  others: readonly SheetData[];
  onGuest: (guest: SheetData | null) => void;
  onInvite: () => void;
  onCancel: () => void;
}

const REFUSALS: Record<Refusal, TranslationKey> = {
  unreadable: 'invitationUnreadable', nameless: 'invitationNameless', yourself: 'invitationYourself',
};
const canPaste = () => typeof navigator.clipboard?.readText === 'function';

/** What the player should know of who is about to sit down. */
function announce(data: SheetData, guest: SheetData) {
  const [name, detail] = [nameOf(guest), characterDetail(guest)];
  if (isKnown(data, guest)) return t('invitationKnown', { name });
  return detail ? t('invitationReadyDetailed', { name, detail }) : t('invitationReady', { name });
}

/** A friend comes in with the portrait they sent, or with their whole sheet. */
export default function InviteForm({
  guest, others, onGuest, onInvite, onCancel,
}: InviteFormProps) {
  const { data } = useSheet();
  const id = useId();
  const file = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');

  const read = (next: string) => {
    setText(next);
    const { guest: found, refusal } = next.trim() ? readInvitation(next, data) : {};
    onGuest(found ?? null);
    setProblem(refusal ? t(REFUSALS[refusal]) : '');
  };
  const paste = async () => {
    try {
      const copied = await navigator.clipboard.readText();
      if (copied.trim()) read(copied);
      else setProblem(t('clipboardEmpty'));
    } catch {
      setProblem(t('clipboardReadFailed'));
    }
  };

  return (
    <form
      className="invite"
      onSubmit={(event) => {
        event.preventDefault();
        if (guest) onInvite();
      }}
    >
      <p id={`${id}-help`}>{t('invitationHelp')}</p>
      <div className="invite-code">
        <textarea
          rows={2}
          value={text}
          aria-label={t('invitationLabel')}
          aria-describedby={`${id}-help ${id}-status`}
          aria-invalid={Boolean(problem) || undefined}
          placeholder='{"character": …}'
          spellCheck={false}
          onChange={(event) => read(event.target.value)}
        />
        {canPaste() && <button type="button" className="secondary" onClick={paste}>{t('invitationPaste')}</button>}
        <button type="button" className="secondary" onClick={() => file.current?.click()}>{t('invitationFile')}</button>
        <input
          ref={file}
          type="file"
          accept=".json"
          hidden
          onChange={async ({ currentTarget }) => {
            const [chosen] = currentTarget.files ?? [];
            if (chosen) read(await chosen.text());
            // The same file can be chosen again.
            if (file.current) file.current.value = '';
          }}
        />
      </div>
      {others.length > 0 && (
        <div className="invite-own">
          <span>{t('invitationOwn')}</span>
          {others.map((other) => (
            <button
              key={nameOf(other)}
              type="button"
              aria-pressed={guest !== null && nameOf(guest) === nameOf(other)}
              onClick={() => {
                setText('');
                setProblem('');
                onGuest(introduced(other));
              }}
            >
              <span aria-hidden="true"><PixelAvatar data={other} bust /></span>
              {nameOf(other)}
            </button>
          ))}
        </div>
      )}
      <p id={`${id}-status`} className="invite-status" role="status" data-problem={Boolean(problem) || undefined}>{problem || (guest && announce(data, guest))}</p>
      <div className="companions-acts">
        <button type="submit" className="primary" disabled={!guest}>{guest ? t(isKnown(data, guest) ? 'updateCompanion' : 'seatCompanion', { name: nameOf(guest) }) : t('inviteCompanion')}</button>
        <button type="button" className="secondary" onClick={onCancel}>{t('cancel')}</button>
      </div>
    </form>
  );
}
