import { t } from '@/shared/i18n';
import { recordDeeds, useCollection } from './model';

/** The last line of the help, for who reads that far: it looks like one more command, and it is no command at all. */
export default function LastLine({ onFind }: { onFind: () => void }) {
  const { found } = useCollection();
  const isFound = found.includes('forgotten');
  const [command, meaning] = isFound ? [t('forgottenDice'), t('lastLineRead')] : ['???', t('lastLine')];
  const line = (
    <>
      <code>{command}</code>
      <span>{meaning}</span>
    </>
  );
  // Nothing is left to find behind it.
  if (isFound) return <p>{line}</p>;
  return (
    <button
      type="button"
      onClick={() => {
        recordDeeds({ lastLines: 1 });
        onFind();
      }}
    >
      {line}
    </button>
  );
}
