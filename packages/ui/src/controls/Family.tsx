import { LOGO_COLORS, PORTRAIT_LOGO_COLORS, VELVET_LOGO_COLORS } from '@chroniques/common';
import Logo from '../Logo';

/** The applications of the family. Each one is in a folder of the site, and Sheets is at its root. */
const FAMILY = {
  sheets: {
    folder: '', name: 'Chroniques Sheets', colors: LOGO_COLORS, purpose: { fr: 'La fiche de personnage.', en: 'The character sheet.' },
  },
  dice: {
    folder: 'dice/', name: 'Chroniques Dice', colors: VELVET_LOGO_COLORS, purpose: { fr: 'Une boîte à dés, sans fiche.', en: 'A dice box, with no sheet.' },
  },
  portraits: {
    folder: 'portraits/', name: 'Chroniques Portraits', colors: PORTRAIT_LOGO_COLORS, purpose: { fr: 'Des visages et des jetons pour les PNJ.', en: 'Faces and tokens for the NPCs.' },
  },
} as const;
export type FamilyMember = keyof typeof FAMILY;

export const addressOf = (member: FamilyMember, root: string) => `${root}${FAMILY[member].folder}`;

interface FamilyProps {
  language: 'fr' | 'en';
  /** The address of the site, from where this application is. */
  root: string;
  /** The others that it leads to. */
  members: readonly FamilyMember[];
}

/** The way to the other applications. Installed, one of them has neither an address bar nor a way back: these links are both. */
export function Family({ language, root, members }: FamilyProps) {
  return (
    <ul className="family">
      {members.map((member) => {
        const { name, colors, purpose } = FAMILY[member];
        return (
          <li key={member}>
            <a href={addressOf(member, root)}>
              <Logo colors={colors} />
              <span>
                <b>{name}</b>
                <small>{purpose[language]}</small>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
