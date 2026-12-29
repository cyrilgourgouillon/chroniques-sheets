import { useState } from 'react';
import { Credits } from '@/features/surprises';
import { t } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';

const GITHUB_URL = 'https://github.com/cyrilgourgouillon';

export default function SheetFooter() {
  const [isEnding, setIsEnding] = useState(false);
  const { plainSheet } = usePreferences();
  return (
    <p className="sheet-footer">
      {t('madeWith')}
      {' '}
      {plainSheet ? '♥' : <button type="button" className="footer-heart reach" data-reach="around" aria-label={t('creditsOpen')} onClick={() => setIsEnding(true)}>♥</button>}
      {' '}
      {t('by')}
      {' '}
      <a className="reach" href={GITHUB_URL} target="_blank" rel="noreferrer">Cyril Gourgouillon</a>
      {isEnding && !plainSheet && <Credits onClose={() => setIsEnding(false)} />}
    </p>
  );
}
