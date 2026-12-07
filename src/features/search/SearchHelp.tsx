import { memo } from 'react';
import type { SearchEntry } from '@/features/search/model';
import { t } from '@/shared/i18n';
import { SearchExample } from './SearchSyntax';

type SearchHelpProps = {
  expanded: boolean;
  onToggle: () => void;
  /** Sheet entries, so `>a:` examples can show which part names something already on the sheet. */
  entries: ReadonlyArray<Pick<SearchEntry, 'section' | 'title'>>;
};

const ADD_EXAMPLES = ['quête', 'sort boule de feu', 'arme', 'capacité', 'équipement', 'équipement Potion 3', 'lien magique', 'pièce 10 po'];

/** "Que pouvez-vous écrire ?" — the syntax legend and examples of every command. */
function SearchHelp({ expanded, onToggle, entries }: SearchHelpProps) {
  return (
    <aside className="search-help" aria-label={t('Aide à la recherche')}>
      <button
        type="button"
        className="search-help-toggle"
        aria-expanded={expanded}
        aria-controls="search-help-content"
        onClick={onToggle}
      >
        <span>{t('Que pouvez-vous écrire ?')}</span>
        <span className="search-help-caret" aria-hidden="true" />
      </button>
      {expanded && (
        <>
          <div className="search-help-legend" aria-label={t('Légende des couleurs')}>
            <span>
              <i className="is-command" aria-hidden="true" />
              {t('Commande reconnue')}
            </span>
            <span>
              <i className="is-valid" aria-hidden="true" />
              {t('Action correspondante')}
            </span>
            <span>
              <i className="is-invalid" aria-hidden="true" />
              {t('Aucune correspondance')}
            </span>
            <span>
              <i className="is-query" aria-hidden="true" />
              {t('Texte recherché')}
            </span>
            <span>
              <i className="is-quantity" aria-hidden="true" />
              {t('Quantité comprise')}
            </span>
          </div>
          <div id="search-help-content" className="search-help-groups">
            <section className="search-help-group" aria-labelledby="search-help-plain-title">
              <h3 id="search-help-plain-title">{t('Recherche en texte libre')}</h3>
              <ul>
                <li>
                  <span>{t('Rechercher dans la fiche')}</span>
                  <code className="search-token-query">{t('acrobaties')}</code>
                </li>
              </ul>
            </section>
            <section className="search-help-group" aria-labelledby="search-help-filter-title">
              <h3 id="search-help-filter-title">{t('Recherche avec filtre de section')}</h3>
              <ul>
                <li>
                  <span>{t('Limiter la recherche à une section')}</span>
                  <SearchExample prefix="sort" filter>{t('boule de feu')}</SearchExample>
                  <SearchExample prefix="quête" filter>{t('dragon')}</SearchExample>
                </li>
              </ul>
            </section>
            <section className="search-help-group" aria-labelledby="search-help-commands-title">
              <h3 id="search-help-commands-title">{t('Commandes')}</h3>
              <ul>
                <li>
                  <span>{t('Lancer une compétence, une sauvegarde ou des dés')}</span>
                  <SearchExample prefix="t">{t('acrobaties')}</SearchExample>
                  <SearchExample prefix="t">{t('force')}</SearchExample>
                  <SearchExample prefix="t">{t('d20+4')}</SearchExample>
                  <SearchExample prefix="t">{t('2d6+3')}</SearchExample>
                </li>
                <li>
                  <span>{t('Ajouter un élément')}</span>
                  {ADD_EXAMPLES.map((example) => (
                    <SearchExample key={example} prefix="a" entries={entries}>{example}</SearchExample>
                  ))}
                </li>
                <li>
                  <span>{t('Retirer un objet de l’inventaire ou des pièces')}</span>
                  <SearchExample prefix="r" entries={entries}>{t('équipement')}</SearchExample>
                  <SearchExample prefix="r">{t('pieces 10 po')}</SearchExample>
                </li>
                <li>
                  <span>{t('Accéder à une section')}</span>
                  <SearchExample prefix="g">{t('sorts')}</SearchExample>
                  <SearchExample prefix="g">{t('caractéristiques')}</SearchExample>
                </li>
                <li>
                  <span>{t('Ouvrir un outil ou lancer un repos')}</span>
                  <SearchExample prefix="o">{t('dés')}</SearchExample>
                  <SearchExample prefix="o">{t('référence')}</SearchExample>
                  <SearchExample prefix="o">{t('repos court')}</SearchExample>
                  <SearchExample prefix="o">{t('repos long')}</SearchExample>
                </li>
              </ul>
            </section>
          </div>
        </>
      )}
    </aside>
  );
}

export default memo(SearchHelp);
