import { useState } from 'react';
import { t } from '@/shared/i18n';
import { nameOf } from '@/shared/sheet/companions';
import { useSheet } from '@/shared/sheet/SheetContext';
import { portraitCode } from './model/invitation';

export default function CopyPortrait() {
  const { data } = useSheet();
  const portrait = nameOf(data) ? portraitCode(data) : null;
  const [result, setResult] = useState<{ code: string; copied: boolean } | null>(null);
  const current = result?.code === portrait ? result : null;

  const copy = async () => {
    if (!portrait) return;
    try {
      await navigator.clipboard.writeText(portrait);
      setResult({ code: portrait, copied: true });
    } catch {
      setResult({ code: portrait, copied: false });
    }
  };

  return (
    <div className="avatar-share">
      <button type="button" className="secondary" disabled={!portrait} onClick={copy}>{t('copyPortrait')}</button>
      <div role="status">
        {!portrait && <p>{t('sharePortraitNameless')}</p>}
        {current?.copied && <p>{t('portraitCopied')}</p>}
      </div>
      {current && !current.copied && (
        <label>
          <span>{t('portraitToCopy')}</span>
          <textarea rows={2} readOnly value={current.code} onFocus={(event) => event.currentTarget.select()} />
        </label>
      )}
    </div>
  );
}
