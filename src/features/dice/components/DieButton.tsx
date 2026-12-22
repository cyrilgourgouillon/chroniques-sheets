import { t } from '@/shared/i18n';
import DieIcon from './DieIcon';

export default function DieButton({ sides, shape, onClick }: { sides: number; shape: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="dice-quick-button"
      onClick={onClick}
      title={t('rollDie', { sides })}
      aria-label={t('rollDie', { sides })}
    >
      {sides === 20 ? <DieIcon className="dice-quick-icon" /> : (
        <span className={`dice-quick-icon dice-quick-shape die-${shape}`} aria-hidden="true" />
      )}
      <span>
        {t('d')}
        {sides}
      </span>
    </button>
  );
}
