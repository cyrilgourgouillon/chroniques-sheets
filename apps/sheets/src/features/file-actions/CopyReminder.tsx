import { useEffect, useState } from 'react';
import { t } from '@/shared/i18n';
import type { CharacterEntry } from '@/shared/sheet/model';
import {
  charactersToCopy, markCopied, readCopies, remindLater,
} from './model/copies';
import './CopyReminder.css';

interface CopyReminderProps {
  characters: readonly CharacterEntry[];
  /** This one writes itself to a file. */
  linkedId?: string | null;
  onCopy: (isAlone: boolean) => void;
}

/** The sheets only live in this browser. Said once in a while, on opening, and only when there is something to lose. */
export default function CopyReminder({ characters, linkedId, onCopy }: CopyReminderProps) {
  const [atRisk] = useState(() => charactersToCopy(characters, readCopies(), Date.now()).map(({ id }) => id));
  const [isDone, setIsDone] = useState(false);
  // Its file is a copy that never gets old.
  useEffect(() => { if (linkedId) markCopied([linkedId]); }, [linkedId]);
  const count = atRisk.filter((id) => id !== linkedId).length;
  if (isDone || !count) return null;
  return (
    <aside className="copy-reminder" role="status">
      <p>{t(count === 1 ? 'copyReminder' : 'copiesReminder', { count })}</p>
      <button type="button" className="secondary" onClick={() => { setIsDone(true); onCopy(characters.length === 1); }}>{t('copyNow')}</button>
      <button type="button" className="quiet" onClick={() => { setIsDone(true); remindLater(); }}>{t('copyLater')}</button>
    </aside>
  );
}
