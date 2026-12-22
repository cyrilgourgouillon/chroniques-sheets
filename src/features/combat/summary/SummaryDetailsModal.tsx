import { lazy, Suspense } from 'react';
import type { CombatEntry } from '@/features/combat/model';
import { RollExpressionChoices } from '@/features/dice';
import { AideddSearchButton } from '@/features/search';
import Modal from '@/shared/ui/common/Modal';

const MarkdownPreview = lazy(() => import('@/shared/ui/fields/MarkdownPreview'));

export default function SummaryDetailsModal({ entry, onClose }: { entry: CombatEntry | null; onClose: () => void }) {
  return (
    <Modal
      isOpen={entry !== null}
      onClose={onClose}
      title={entry?.name ?? ''}
      className="app-modal--combat-details"
      headerActions={entry && <AideddSearchButton fieldName={entry.nameField} />}
      initialFocus=".app-modal-close"
    >
      {entry && (
        <>
          {entry.description && (
            <div className="summary-markdown summary-description-full">
              <Suspense fallback={null}>
                <MarkdownPreview value={entry.description} />
              </Suspense>
            </div>
          )}
          <RollExpressionChoices name={entry.name} expressions={entry.rolls} onRoll={onClose} />
        </>
      )}
    </Modal>
  );
}
