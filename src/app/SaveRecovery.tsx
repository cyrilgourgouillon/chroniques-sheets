import Modal from '@/shared/ui/common/Modal';
import './SaveRecovery.css';

interface SaveRecoveryProps {
  saveFailed: boolean;
  onRetrySave: () => void;
  corruptRecovery: { raw: string; preserved: boolean } | null;
  onDownloadCorrupt: () => void;
  onDiscardCorrupt: () => void;
}

/**
 * Persistent save/recovery controls. Unlike a transient toast, these stay
 * available until the user acts: a failed save needs a retry and a corrupt
 * payload must not be overwritten without an explicit decision.
 */
export default function SaveRecovery({
  saveFailed, onRetrySave, corruptRecovery, onDownloadCorrupt, onDiscardCorrupt,
}: SaveRecoveryProps) {
  return (
    <>
      {saveFailed && !corruptRecovery && (
        <div className="save-recovery-banner" role="alert">
          <span>⚠ Sauvegarde impossible — vos dernières modifications ne sont pas encore enregistrées.</span>
          <button type="button" className="sheet-button" onClick={onRetrySave}>
            Réessayer
          </button>
        </div>
      )}
      <Modal
        isOpen={Boolean(corruptRecovery)}
        onClose={() => {}}
        title="Sauvegarde illisible"
        eyebrow="Récupération"
        className="app-modal--recovery"
        dismissible={false}
      >
        <div className="save-recovery-copy">
          <p>
            La sauvegarde de ce navigateur est endommagée ou illisible. Rien n’a été écrasé :
            {' '}
            {corruptRecovery?.preserved
              ? 'une copie brute a été conservée dans le stockage du navigateur.'
              : 'la copie de secours n’a pas pu être écrite dans le stockage du navigateur.'}
          </p>
          <p>
            Téléchargez le fichier brut avant de repartir sur une fiche vierge. Vous pourrez
            ensuite tenter de le réparer et le réimporter.
          </p>
          <div className="save-recovery-actions">
            <button type="button" className="sheet-button" onClick={onDownloadCorrupt}>
              Télécharger la sauvegarde brute
            </button>
            <button type="button" className="sheet-button save-recovery-discard" onClick={onDiscardCorrupt}>
              Repartir sur une fiche vierge
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
