import { t, type TranslationKey } from '@/shared/i18n';
import type { SheetData } from '@/shared/sheet/types';
import type { PaletteEntry } from './paletteTypes';

export const signed = (amount: number) => (amount < 0 ? `−${-amount}` : `+${amount}`);
export const change = (before: number, after: number) => `${before} → ${after}`;

/** Something of the sheet that Enter changes at once, with what it gives. */
export const applied = (key: string, icon: PaletteEntry['icon'], kindKey: TranslationKey, title: string, detail: string, effect: (data: SheetData) => SheetData): PaletteEntry => ({
  key,
  icon,
  kind: t(kindKey),
  title,
  detail,
  rank: 0,
  actions: [{ id: 'apply', label: t('paletteApply'), effect: { type: 'change', change: effect, message: `${title} : ${detail}` } }],
});

/** Shown with its reason, but nothing runs. */
export const refused = (entry: PaletteEntry, reason: string): PaletteEntry => ({ ...entry, detail: reason, actions: entry.actions.map((action) => ({ ...action, disabled: true })) });
