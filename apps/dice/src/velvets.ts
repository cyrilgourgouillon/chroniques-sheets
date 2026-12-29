/** The lining of the box. */
export const VELVETS = {
  emerald: { fr: 'Émeraude', en: 'Emerald', color: '#15614e' },
  ruby: { fr: 'Bordeaux', en: 'Burgundy', color: '#84263c' },
  navy: { fr: 'Saphir', en: 'Sapphire', color: '#224c83' },
  purple: { fr: 'Améthyste', en: 'Amethyst', color: '#663977' },
  ochre: { fr: 'Ambre', en: 'Amber', color: '#955023' },
  grey: { fr: 'Graphite', en: 'Graphite', color: '#47474d' },
};
export type Velvet = keyof typeof VELVETS;
export const VELVET_NAMES = Object.keys(VELVETS) as Velvet[];
