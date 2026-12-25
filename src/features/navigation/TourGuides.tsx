import { t } from '@/shared/i18n';
import { usePreferences } from '@/shared/preferences';
import { useSheet } from '@/shared/sheet/SheetContext';
import Icon from '@/shared/ui/common/Icon';
import {
  stepsFor, TOURS, toursFor, type TourId,
} from './tours';
import './TourGuides.css';

/** The tour of the page, then one guide for each thing that a player has to do. */
export default function TourGuides({ onStart }: { onStart: (tour: TourId) => void }) {
  const { data } = useSheet();
  const preferences = usePreferences();
  return (
    <section className="tour-guides" aria-labelledby="tour-guides-title">
      <h3 id="tour-guides-title">{t('tourGuides')}</h3>
      <p>{t('tourGuidesHint')}</p>
      <ul>
        {toursFor(data).map((id) => {
          const { titleKey, icon } = TOURS[id];
          const name = t(titleKey);
          // As many for a mouse as for a finger.
          const count = stepsFor(id, 'mouse', preferences).length;
          return (
            <li key={id}>
              <button type="button" data-first={id === 'quick' || undefined} aria-label={id === 'quick' ? t('quickTourStart') : t('tourStart', { name, count })} onClick={() => onStart(id)}>
                <Icon name={icon} />
                <b>{name}</b>
                <small>{t('tourLength', { count })}</small>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
