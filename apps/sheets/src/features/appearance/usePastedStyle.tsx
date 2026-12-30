import { useEffect, useState, type ReactNode } from 'react';
import { t, type TranslationKey } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { readStyle, withStyle } from '@chroniques/portrait';

const SAID_FOR_MS = 6000;

/** The look of somebody else for this character, from Portraits or from another sheet. Their name and the rest stay. */
export function usePastedStyle(): { paste: () => void; note: ReactNode } {
  const { apply } = useSheet();
  const [said, say] = useState<{ key: TranslationKey; isProblem?: boolean } | null>(null);
  /** Where to paste by hand, when the browser keeps its clipboard to itself. */
  const [isByHand, setByHand] = useState(false);

  useEffect(() => {
    if (!said || said.isProblem) return undefined;
    const timer = setTimeout(() => say(null), SAID_FOR_MS);
    return () => clearTimeout(timer);
  }, [said]);

  const wear = (text: string) => {
    const style = readStyle(text);
    if (!style) {
      say({ key: text.trim() ? 'styleUnreadable' : 'clipboardEmpty', isProblem: true });
      return;
    }
    apply((sheet) => withStyle(sheet, style));
    setByHand(false);
    say({ key: 'stylePasted' });
  };
  const paste = async () => {
    let text: string;
    try {
      text = await navigator.clipboard.readText();
    } catch {
      say(null);
      setByHand(true);
      return;
    }
    wear(text);
  };

  const note = (
    <div className="avatar-pasted">
      {isByHand && (
        <label>
          <span>{t('styleByHand')}</span>
          {/* eslint-disable-next-line jsx-a11y/no-autofocus -- the button that was pressed leads here */}
          <textarea rows={2} autoFocus defaultValue="" spellCheck={false} onChange={(event) => { if (event.target.value.trim()) wear(event.target.value); }} />
        </label>
      )}
      <p role="status" data-problem={said?.isProblem || undefined}>{said && t(said.key)}</p>
    </div>
  );
  return { paste, note };
}
