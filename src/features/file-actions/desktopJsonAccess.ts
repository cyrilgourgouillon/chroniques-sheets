export const DESKTOP_JSON_MIN_WIDTH = 1200;

export const canShowRawJsonEditor = (viewportWidth: number) => viewportWidth >= DESKTOP_JSON_MIN_WIDTH;
