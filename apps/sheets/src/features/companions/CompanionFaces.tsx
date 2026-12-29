import { PixelAvatar } from '@/features/appearance';
import { t } from '@/shared/i18n';
import { nameOf } from '@/shared/sheet/companions';
import { useEditing } from '@/shared/sheet/editing';
import { useCompanions } from './useCompanions';
import './Companions.css';

/** The faces of the friends, under the name of the character. They lead to the table, and so does a button as long as nobody sits there. */
export function CompanionFaces() {
  const companions = useCompanions();
  const { openCompanions } = useEditing();
  if (!companions.length) return <button type="button" className="companion-faces-none reach" title={t('inviteCompanion')} onClick={openCompanions}>{t('companions')}</button>;
  const label = t('companionsNamed', { names: companions.map(nameOf).join(', ') });
  return (
    <button type="button" className="companion-faces reach" aria-label={label} title={label} onClick={openCompanions}>
      {companions.map((companion) => <span key={nameOf(companion)} aria-hidden="true"><PixelAvatar data={companion} bust /></span>)}
    </button>
  );
}

/** The same with their names, in the story of the character. Without any, a way to call some. */
export function CompanionNames() {
  const companions = useCompanions();
  const { openCompanions } = useEditing();
  return (
    <div className="companion-names">
      <h3>{t('companions')}</h3>
      {companions.map((companion) => (
        <button key={nameOf(companion)} type="button" onClick={openCompanions}>
          <span aria-hidden="true"><PixelAvatar data={companion} bust /></span>
          {nameOf(companion)}
        </button>
      ))}
      {companions.length === 0 && <button type="button" className="companion-names-invite" onClick={openCompanions}>{t('inviteCompanion')}</button>}
    </div>
  );
}
