import type { IconName } from '@/shared/ui/common/Icon';

export type StatusTone = 'info' | 'success' | 'error' | 'warning';

interface StatusOptions {
  durationMs?: number;
  icon?: IconName;
}

export type NotifyStatus = (message: string, tone?: StatusTone, options?: StatusOptions) => void;
