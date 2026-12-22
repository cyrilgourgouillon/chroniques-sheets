/** The native confirmation is enough for rare, destructive operations. */
// eslint-disable-next-line no-alert -- see above
export const confirmAction = (message: string) => window.confirm(message);
