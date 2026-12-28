const THRESHOLDS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((rank) => (rank + 0.5) / 16);

/** An ordered dither: the share of pixels to paint decides which ones, in a regular weave. */
export const isWoven = (x: number, y: number, share: number) => share > THRESHOLDS[(((y % 4) + 4) % 4) * 4 + (((x % 4) + 4) % 4)];
