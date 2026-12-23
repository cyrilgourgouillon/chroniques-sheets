import { AT_REST, PixelAvatar } from '@/features/appearance';
import { useCat } from '@/features/collection';
import { useFrog } from '@/features/surprises';
import { t } from '@/shared/i18n';
import { useEditing } from '@/shared/sheet/editing';
import { useSheet } from '@/shared/sheet/SheetContext';
import { useLiveliness } from '../hooks/useLiveliness';

export default function Portrait() {
  const { data } = useSheet();
  const { edit } = useEditing();
  const pose = useLiveliness();
  const cat = useCat();
  const frog = useFrog();
  return (
    <button type="button" className="who-portrait" aria-label={t('editAppearance')} title={t('editAppearance')} onClick={() => edit({ kind: 'portrait' })}>
      <PixelAvatar data={data} pose={frog === undefined ? pose : { ...AT_REST, frog }} cat={cat} />
    </button>
  );
}
