import type { Roll } from '@chroniques/dice-core';

const D20 = 20;

const isDisgraceful = ({ dice }: Roll) => dice.some(({ sides, value, dropped }) => sides === D20 && value === 1 && !dropped);

/** Two natural 1s in a row: every table knows what such a die deserves. The next throw sets it free. */
export const isJailed = ([last, previous]: readonly Roll[]) => Boolean(last && previous && isDisgraceful(last) && isDisgraceful(previous));
