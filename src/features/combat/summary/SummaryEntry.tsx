import {
  lazy, Suspense, type ReactNode,
} from 'react';
import type { CombatEntry } from '@/features/combat/model';
import { RollExpressionChips } from '@/features/dice';
import { t } from '@/shared/i18n';
import Icon from '@/shared/ui/common/Icon';

const MarkdownPreview = lazy(() => import('@/shared/ui/fields/MarkdownPreview'));

interface SummaryEntryProps {
  entry: CombatEntry;
  /** The key that triggers the entry, where there is a keyboard. */
  shortcut?: string;
  /** What tells the entry apart in a few words, next to its name. */
  meta?: ReactNode;
  /** The actions of the entry, before its own rolls. */
  actions?: ReactNode;
  /** The controls that spend something, after the rolls. */
  controls?: ReactNode;
  onDetails: (entry: CombatEntry) => void;
}

/** One line of the summary: name, actions, and the beginning of the description underneath. */
export default function SummaryEntry({
  entry, shortcut, meta, actions, controls, onDetails,
}: SummaryEntryProps) {
  const { name, description, rolls } = entry;
  const hasActions = Boolean(actions || controls || rolls.length);
  return (
    <li className="summary-entry">
      <div className="summary-entry-heading">
        {shortcut && <kbd className="summary-entry-key" aria-hidden="true">{shortcut}</kbd>}
        {description || rolls.length ? (
          <button
            type="button"
            className="summary-entry-name"
            aria-haspopup="dialog"
            aria-label={t('combatDetailsFor', { name })}
            title={t('combatDetailsFor', { name })}
            onClick={() => onDetails(entry)}
          >
            <strong>{name}</strong>
            <Icon name="info" />
          </button>
        ) : <strong className="summary-entry-name">{name}</strong>}
        {meta && <span className="summary-entry-meta">{meta}</span>}
      </div>
      {hasActions && (
        <div className="summary-entry-actions">
          {actions}
          <RollExpressionChips name={name} expressions={rolls} />
          {controls}
        </div>
      )}
      {description && (
        <div className="summary-markdown summary-description-preview" inert>
          <Suspense fallback={null}>
            <MarkdownPreview value={description} />
          </Suspense>
        </div>
      )}
    </li>
  );
}
