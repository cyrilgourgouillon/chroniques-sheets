import { t } from '@/shared/i18n';

const isApple = () => /Mac|iPhone|iPad/.test(navigator.platform);

function keyName(key: string) {
  if (key === 'Échap') return t('esc');
  return key === 'Ctrl' && isApple() ? '⌘' : key;
}

export default function ShortcutKeys({ keys }: { keys: readonly string[] }) {
  return <span className="shortcut-keys">{keys.map((key) => <kbd key={key}>{keyName(key)}</kbd>)}</span>;
}
