import { memo } from 'react';
import type { SearchEntry } from '@/features/search/model';
import { t, useLanguage } from '@/shared/i18n';
import { SearchExample } from './SearchSyntax';

type SearchHelpProps = {
  expanded: boolean;
  onToggle: () => void;
  /** Sheet entries, so `>a:` examples can show which part names something already on the sheet. */
  entries: ReadonlyArray<Pick<SearchEntry, 'section' | 'title'>>;
};

/** On-demand syntax legend and examples of every command. */
function SearchHelp({ expanded, onToggle, entries }: SearchHelpProps) {
  useLanguage();
  const addExamples = [
    t('questKeyword'),
    `${t('spellKeyword')} ${t('fireball')}`,
    t('weaponKeyword'),
    t('featureKeyword'),
    t('equipment'),
    `${t('equipment')} ${t('potionExample')} 3`,
    t('magicItemKeyword'),
    t('coinSearchExample'),
  ];
  return (
    <aside className="search-help" aria-label={t('searchHelp')}>
      <button
        type="button"
        className="search-help-toggle"
        aria-expanded={expanded}
        aria-controls={expanded ? 'search-help-content' : undefined}
        onClick={onToggle}
      >
        <span>{t(expanded ? 'hideSearchExamples' : 'searchExamplesTitle')}</span>
        <span className="search-help-caret" aria-hidden="true" />
      </button>
      {expanded && (
        <div id="search-help-content">
          <div className="search-help-legend" aria-label={t('colorLegend')}>
            <span>
              <i className="is-command" aria-hidden="true" />
              {t('commandRecognized')}
            </span>
            <span>
              <i className="is-valid" aria-hidden="true" />
              {t('matchingAction')}
            </span>
            <span>
              <i className="is-invalid" aria-hidden="true" />
              {t('noMatch')}
            </span>
            <span>
              <i className="is-query" aria-hidden="true" />
              {t('searchText')}
            </span>
            <span>
              <i className="is-quantity" aria-hidden="true" />
              {t('quantityDetected')}
            </span>
          </div>
          <div className="search-help-groups">
            <section className="search-help-group" aria-labelledby="search-help-plain-title">
              <h3 id="search-help-plain-title">{t('freeTextSearch')}</h3>
              <ul>
                <li>
                  <span>{t('searchTheSheet')}</span>
                  <code className="search-token-query">{t('acrobatics')}</code>
                </li>
              </ul>
            </section>
            <section className="search-help-group" aria-labelledby="search-help-filter-title">
              <h3 id="search-help-filter-title">{t('searchWithinASection')}</h3>
              <ul>
                <li>
                  <span>{t('limitSearchToASection')}</span>
                  <SearchExample prefix={t('spellKeyword')} filter>{t('fireball')}</SearchExample>
                  <SearchExample prefix={t('questKeyword')} filter>dragon</SearchExample>
                </li>
              </ul>
            </section>
            <section className="search-help-group" aria-labelledby="search-help-commands-title">
              <h3 id="search-help-commands-title">{t('commands')}</h3>
              <ul>
                <li>
                  <span>{t('rollCommandHelp')}</span>
                  <SearchExample prefix="t">{t('acrobatics')}</SearchExample>
                  <SearchExample prefix="t">{t('strength')}</SearchExample>
                  <SearchExample prefix="t">d20+4</SearchExample>
                  <SearchExample prefix="t">2d6+3</SearchExample>
                </li>
                <li>
                  <span>{t('addAnItem')}</span>
                  {addExamples.map((example) => (
                    <SearchExample key={example} prefix="a" entries={entries}>{example}</SearchExample>
                  ))}
                </li>
                <li>
                  <span>{t('removeCommandHelp')}</span>
                  <SearchExample prefix="r" entries={entries}>{t('equipment')}</SearchExample>
                  <SearchExample prefix="r">{t('coinSearchExample')}</SearchExample>
                </li>
                <li>
                  <span>{t('goToASection')}</span>
                  <SearchExample prefix="g">{t('spells')}</SearchExample>
                  <code>
                    <span className="search-token-marker">{'>'}</span>
                    {' '}
                    <span className="search-token-argument is-valid">{t('spellsPanelName').toLowerCase()}</span>
                  </code>
                </li>
                <li>
                  <span>{t('openCommandHelp')}</span>
                  <SearchExample prefix="o">{t('dice')}</SearchExample>
                  <SearchExample prefix="o">{t('reference')}</SearchExample>
                  <SearchExample prefix="o">{t('shortRestExample')}</SearchExample>
                  <SearchExample prefix="o">{t('longRestExample')}</SearchExample>
                </li>
              </ul>
            </section>
          </div>
        </div>
      )}
    </aside>
  );
}

export default memo(SearchHelp);
