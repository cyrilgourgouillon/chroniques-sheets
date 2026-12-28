/** AideDD has no page for each name that could be guessed: its search finds them. */
export const encyclopediaLink = (name: string) => `https://www.aidedd.org/search/?${new URLSearchParams({ q: name }).toString()}`;
