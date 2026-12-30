import type { ReactNode } from 'react';
import { t, useLanguage } from '@/shared/i18n';
import { useSheet } from '@/shared/sheet/SheetContext';
import { nameIn, raceOf } from '@chroniques/portrait';
import { PortraitEditor } from '@chroniques/portrait/editor';
import PixelAvatar from './PixelAvatar';

/** The workshop of the portrait. The character stays in sight, as they are doing, while the player chooses. */
export default function AvatarEditor({ share }: { share: ReactNode }) {
  const { data, apply } = useSheet();
  const language = useLanguage();
  return (
    <section className="avatar-workshop" aria-label={t('avatarWorkshop')}>
      <PortraitEditor
        isOfASheet
        fields={data}
        language={language}
        onChange={(more) => apply((sheet) => ({ ...sheet, ...more }))}
        head={(
          <div className="avatar-workshop-heading">
            <PixelAvatar data={data} />
            <div>
              <h3>{t('avatarWorkshop')}</h3>
              <p>{nameIn(language, raceOf(data), data.avatar_gender === 'female')}</p>
              {share}
            </div>
          </div>
        )}
      />
    </section>
  );
}
