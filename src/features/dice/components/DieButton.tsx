import { t } from '@/shared/i18n';
/** One die of the tray. The silhouette comes from CSS, the colours from the theme. */
export default function DieButton({ sides, shape, onClick }) {
  return (
    <button
      type="button"
      className={`die die-${shape}`}
      onClick={onClick}
      title={t('rollDie', { sides })}
      aria-label={t('rollDie', { sides })}
    >
      <span className="die-label">
        {t('d')}
        {sides}
      </span>
    </button>
  );
}
