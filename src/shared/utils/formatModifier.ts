/** With a real minus sign, as wide as the plus. Only to be read: expressions are typed with a hyphen. */
export const formatModifier = (value: number) => `${value < 0 ? '−' : '+'}${Math.abs(value)}`;
