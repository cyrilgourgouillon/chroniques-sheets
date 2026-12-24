import { t } from '@/shared/i18n';
import { useCollection } from './model';

/**
 * The place of the rarest dice, for as long as nobody has them: the sun, right behind what hides it. It says that there
 * is something, and never what. Only the notebook gives its clue, to who asks for them.
 */
export default function SealedSet({ hasClues = false }: { hasClues?: boolean }) {
  const { clues } = useCollection();
  return (
    <div className="sealed-set">
      <span className="sealed-sky" aria-hidden="true"><i /></span>
      <div>
        <b>{t('sealedSet')}</b>
        <p>{t(hasClues && clues ? 'eclipseRiddle' : 'sealedSetHint')}</p>
      </div>
    </div>
  );
}
