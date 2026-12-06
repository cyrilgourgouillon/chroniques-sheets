export type StatusTone = 'info' | 'success' | 'error' | 'warning';

export type NotifyStatus = (message: string, tone?: StatusTone) => void;
