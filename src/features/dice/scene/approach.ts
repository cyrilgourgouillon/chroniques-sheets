/** Share of the way covered in this time, whatever the frame rate. The longer the lag, the softer. */
export const approach = (seconds: number, lag: number) => 1 - Math.exp(-seconds / lag);
