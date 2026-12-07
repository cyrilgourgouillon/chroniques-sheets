/** Lifecycle of a quest, in the order it usually goes through. */
export const QUEST_STATUSES = [
  { value: '', label: '—', labelKey: 'emptyOption' as const },
  { value: 'proposee', label: 'Proposée', labelKey: 'proposed' as const },
  { value: 'en_cours', label: 'En cours', labelKey: 'inProgress' as const },
  { value: 'terminee', label: 'Terminée', labelKey: 'questCompleted' as const },
  { value: 'echouee', label: 'Échouée', labelKey: 'questFailed' as const },
  { value: 'abandonnee', label: 'Abandonnée', labelKey: 'questAbandoned' as const },
];
