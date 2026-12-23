/** Takes the place of the dice thrown by hand, which `vite.config.ts` leaves out: here, one clicks. */
export const createManualThrow = () => ({ draw: () => false, destroy() {} });
