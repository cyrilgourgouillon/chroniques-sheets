/** Lifecycle of a quest, in the order it usually goes through. */
export const QUEST_STATUSES = [
  { value: 'proposee', labelKey: 'proposed' as const },
  { value: 'en_cours', labelKey: 'inProgress' as const },
  { value: 'terminee', labelKey: 'questCompleted' as const },
  { value: 'echouee', labelKey: 'questFailed' as const },
  { value: 'abandonnee', labelKey: 'questAbandoned' as const },
];
