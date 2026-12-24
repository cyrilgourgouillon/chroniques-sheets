import { t } from '@/shared/i18n';
import { useCollection } from './model';

/** The last line of the help, for who reads that far. The others can be clicked: this one has to be typed. */
export default function LastLine() {
  const { found } = useCollection();
  const isFound = found.includes('forgotten');
  return (
    <p>
      <code>{t(isFound ? 'forgottenDice' : 'lastLineCommand')}</code>
      <span>{t(isFound ? 'lastLineRead' : 'lastLine')}</span>
    </p>
  );
}
