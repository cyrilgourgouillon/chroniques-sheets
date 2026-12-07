import { t } from '@/shared/i18n';

const GITHUB_URL = 'https://github.com/cyrilgourgouillon';

export default function SheetFooter() {
  return (
    <p className="sheet-footer">
      {t('Made with')}
      {' '}
      <span className="footer-heart">{t('❤️')}</span>
      {' '}
      {t('by')}
      {' '}
      <a href={GITHUB_URL} target="_blank" rel="noreferrer">{t('Cyril Gourgouillon')}</a>
    </p>
  );
}
