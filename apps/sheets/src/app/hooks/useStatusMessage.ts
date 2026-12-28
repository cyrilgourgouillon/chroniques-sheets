import {
  useCallback, useEffect, useRef, useState,
} from 'react';
import type { NotifyStatus, StatusTone } from '@/shared/types/status';
import type { IconName } from '@/shared/ui/common/Icon';

const RESET_DELAY_MS = 2500;

type Status = { message: string; tone: StatusTone; icon?: IconName };

/** Transient toolbar message: empty until something is notified, cleared again after a short delay. */
export function useStatusMessage(resetDelayMs = RESET_DELAY_MS) {
  const [status, setStatus] = useState<Status>({ message: '', tone: 'info' });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const notify = useCallback<NotifyStatus>(
    (message, tone = 'info', { icon, durationMs = resetDelayMs } = {}) => {
      setStatus({ message, tone, icon });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setStatus({ message: '', tone }), durationMs);
    },
    [resetDelayMs],
  );

  return [status, notify] as const;
}
