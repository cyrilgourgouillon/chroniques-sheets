import { useState } from 'react';
import { Credits } from '@/features/surprises';
import { t } from '@/shared/i18n';

const GITHUB_URL = 'https://github.com/cyrilgourgouillon';

export default function SheetFooter() {
  const [isEnding, setIsEnding] = useState(false);
  return (
    <p className="sheet-footer">
      {t('madeWith')}
      {' '}
      <button type="button" className="footer-heart" aria-label={t('creditsOpen')} onClick={() => setIsEnding(true)}>♥</button>
      {' '}
      {t('by')}
      {' '}
      <a href={GITHUB_URL} target="_blank" rel="noreferrer">Cyril Gourgouillon</a>
      {isEnding && <Credits onClose={() => setIsEnding(false)} />}
    </p>
  );
}
