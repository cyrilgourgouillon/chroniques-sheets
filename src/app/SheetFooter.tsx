import { t } from '@/shared/i18n';

const GITHUB_URL = 'https://github.com/cyrilgourgouillon';

export default function SheetFooter() {
  return (
    <p className="sheet-footer">
      {t('madeWith')}
      {' '}
      <span className="footer-heart" role="img" aria-label="♥">♥</span>
      {' '}
      {t('by')}
      {' '}
      <a href={GITHUB_URL} target="_blank" rel="noreferrer">Cyril Gourgouillon</a>
    </p>
  );
}
