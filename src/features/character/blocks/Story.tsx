import { isFlagged } from '@/features/character/model';
import { CompanionNames } from '@/features/companions';
import { t } from '@/shared/i18n';
import { useEditing } from '@/shared/sheet/editing';
import { fieldText } from '@/shared/sheet/fieldText';
import { useSheet } from '@/shared/sheet/SheetContext';
import Block from '@/shared/ui/blocks/Block';
import { Facts, Prose } from '@/shared/ui/blocks/Card';
import { ARMOR_FIELDS, PROFICIENCY_FIELDS, STORY_FIELDS } from '../model/storyFields';

/** What the character looks like, and what drives them. */
export function Story() {
  const { data } = useSheet();
  const { edit } = useEditing();
  const parts = STORY_FIELDS.filter(({ field }) => fieldText(data[field]).trim());
  return (
    <Block title={t('character')} id="header" chapter="histoire" onEdit={() => edit({ kind: 'story' })}>
      {parts.length > 0 ? (
        <dl className="story">
          {parts.map(({ field, labelKey }) => (
            <div key={field} data-field={field}>
              <dt>{t(labelKey)}</dt>
              <dd><Prose value={fieldText(data[field])} /></dd>
            </div>
          ))}
        </dl>
      ) : <p className="empty">{t('emptyStory')}</p>}
      <CompanionNames />
    </Block>
  );
}

export function Proficiencies() {
  const { data } = useSheet();
  const { edit } = useEditing();
  const armor = ARMOR_FIELDS.filter(({ field }) => isFlagged(data, field)).map(({ labelKey }) => t(labelKey).toLowerCase()).join(', ');
  const facts = [
    [t('armor'), armor] as const,
    ...PROFICIENCY_FIELDS.map(({ field, labelKey }) => [t(labelKey), fieldText(data[field]).trim()] as const),
  ].filter(([, value]) => value);
  return (
    <Block title={t('proficiencies')} id="maitrises" chapter="histoire" onEdit={() => edit({ kind: 'proficiencies' })}>
      {facts.length > 0 ? <Facts facts={facts} className="facts--page" /> : <p className="empty">{t('emptyProficiencies')}</p>}
    </Block>
  );
}
