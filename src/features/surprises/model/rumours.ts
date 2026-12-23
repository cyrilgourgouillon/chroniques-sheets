/** Overheard at the counter. A game master in a hurry may use them. */
export const RUMOURS: readonly Record<'fr' | 'en', string>[] = [
  { fr: 'On a revu le mort de mardi. Il va mieux.', en: 'Tuesday’s dead man was seen again. He is feeling better.' },
  { fr: 'Le puits du village répond, mais seulement aux questions impolies.', en: 'The village well answers, but only to rude questions.' },
  { fr: 'Quelqu’un achète les vieilles clés. Toutes les vieilles clés.', en: 'Someone is buying old keys. All the old keys.' },
  { fr: 'Le pont est gardé par un troll. Il est très poli depuis qu’il a un comptable.', en: 'The bridge is guarded by a troll. Very polite, since he hired an accountant.' },
  { fr: 'La statue de la place a changé de main pour tenir son épée.', en: 'The statue on the square now holds its sword in the other hand.' },
  { fr: 'Le baron paie bien. C’est ce qui inquiète tout le monde.', en: 'The baron pays well. That is what worries everyone.' },
  { fr: 'Trois moutons ont disparu. Un seul est revenu, et il en sait trop.', en: 'Three sheep went missing. Only one came back, and it knows too much.' },
  { fr: 'N’achetez pas la carte au trésor du borgne. Enfin, pas la deuxième.', en: 'Do not buy the one-eyed man’s treasure map. Not the second one, anyway.' },
  { fr: 'Il pousse des portes dans la forêt. Sans murs autour.', en: 'Doors are growing in the forest. With no walls around them.' },
  { fr: 'La sorcière du marais cherche un apprenti. Le précédent coasse encore.', en: 'The witch of the marsh needs an apprentice. The last one still croaks.' },
  { fr: 'Le phare s’est allumé cette nuit. On n’a pas de phare.', en: 'The lighthouse was lit last night. We do not have a lighthouse.' },
  { fr: 'Le forgeron ne dort plus depuis qu’il a réparé cette épée.', en: 'The smith has not slept since he mended that sword.' },
  { fr: 'Un dragon a été vu au nord. Il demandait son chemin.', en: 'A dragon was seen up north. It was asking for directions.' },
  { fr: 'La nouvelle prêtresse a une ombre de trop.', en: 'The new priestess has one shadow too many.' },
  { fr: 'Le tavernier jure que ce coffre n’était pas là hier.', en: 'The innkeeper swears that chest was not there yesterday.' },
  { fr: 'Ne jouez pas aux cartes avec la dame en gris. Elle a déjà gagné.', en: 'Do not play cards with the lady in grey. She has already won.' },
  { fr: 'Les cloches ont sonné treize fois. Le clocher a brûlé l’an dernier.', en: 'The bells rang thirteen times. The belfry burnt down last year.' },
  { fr: 'Un groupe d’aventuriers est descendu dans la crypte. Leurs chevaux sont à vendre.', en: 'A band of adventurers went down into the crypt. Their horses are for sale.' },
  { fr: 'Le corbeau du moulin connaît votre prénom.', en: 'The crow at the mill knows your name.' },
  { fr: 'On dit que les loups ont appris à frapper avant d’entrer.', en: 'They say the wolves have learnt to knock before coming in.' },
];

/**
 * How to call the rarest dice, told by two people who do not know each other. Hardly any visit hears of it: the notebook
 * only says that they exist.
 */
export const RITUAL = {
  tavern: { fr: 'Un voyageur inspiré a éteint toutes les lampes, puis gardé deux dés dans sa main sans bouger. Il jure que le soleil s’est caché.', en: 'A traveller, inspired that night, put out every lamp, then kept two dice in one hand without moving. They swear that the sun went into hiding.' },
  door: { fr: 'L’inspiré n’attend pas\u00a0: il fait la nuit, referme la main sur les deux, et compte jusqu’à quinze.', en: 'The inspired do not wait: they make the night fall, close their hand on both, and count to fifteen.' },
} as const satisfies Record<string, Record<'fr' | 'en', string>>;

/** One visit out of so many. More often behind the door: one has to say the word again each time. */
const TOLD_EVERY: Record<keyof typeof RITUAL, number> = { tavern: 25, door: 12 };

/** Whether this visit is the one. Never for who has the dice already. */
export const tellsRitual = (place: keyof typeof RITUAL, visit: number, hasDice: boolean) => !hasDice && visit % TOLD_EVERY[place] === 0;
